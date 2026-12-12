package pe.cibertec.meteoro.shared;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;

/**
 * Límite básico por dirección IP para el registro público de incidencias.
 *
 * Usa remoteAddr y deliberadamente no confía en X-Forwarded-For, que un cliente
 * podría falsificar si el proxy inverso no está configurado como confiable.
 * El estado es local al proceso: en despliegues con varias instancias se debe
 * aplicar el límite también en el proxy/API gateway o usar un almacén compartido.
 */
@Component
@Order(20)
public class PublicReportRateLimitFilter extends OncePerRequestFilter {

    private static final String REPORT_PATH = "/api/v1/reports";
    private static final int MAX_CLIENT_BUCKETS = 10_000;

    private final int maxRequests;
    private final long windowNanos;
    private final LongSupplier ticker;
    private final ConcurrentHashMap<String, ClientWindow> clients = new ConcurrentHashMap<>();
    private volatile long lastCleanupNanos = Long.MIN_VALUE;

    @Autowired
    public PublicReportRateLimitFilter(
            @Value("${app.public-report-rate-limit.max-requests:10}") int maxRequests,
            @Value("${app.public-report-rate-limit.window-seconds:60}") long windowSeconds
    ) {
        this(maxRequests, windowSeconds, System::nanoTime);
    }

    PublicReportRateLimitFilter(int maxRequests, long windowSeconds, LongSupplier ticker) {
        if (maxRequests < 1 || windowSeconds < 1) {
            throw new IllegalArgumentException("El límite y la ventana deben ser mayores que cero");
        }
        this.maxRequests = maxRequests;
        this.windowNanos = TimeUnit.SECONDS.toNanos(windowSeconds);
        this.ticker = ticker;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        boolean createReport = REPORT_PATH.equals(path);
        boolean uploadEvidence = path.matches(
                "^/api/v1/reports/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/evidence$"
        );
        return !createReport && !uploadEvidence;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {
        long now = ticker.getAsLong();
        cleanupExpired(now);

        String clientIp = request.getRemoteAddr();
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = "unknown";
        }

        ClientWindow window = clients.get(clientIp);
        if (window == null && clients.size() >= MAX_CLIENT_BUCKETS) {
            cleanupExpired(now);
            if (clients.size() >= MAX_CLIENT_BUCKETS) {
                reject(response, 60);
                return;
            }
        }

        ClientWindow selected = clients.computeIfAbsent(clientIp, ignored -> new ClientWindow(now));
        long retryAfter = selected.tryAcquire(now, windowNanos, maxRequests);
        if (retryAfter > 0) {
            reject(response, retryAfter);
            return;
        }

        chain.doFilter(request, response);
    }

    private void cleanupExpired(long now) {
        if (lastCleanupNanos != Long.MIN_VALUE && now - lastCleanupNanos < windowNanos) {
            return;
        }
        lastCleanupNanos = now;
        clients.entrySet().removeIf(entry -> entry.getValue().isExpired(now, windowNanos));
    }

    private static void reject(HttpServletResponse response, long retryAfterSeconds) throws IOException {
        response.setStatus(429);
        response.setHeader("Retry-After", Long.toString(Math.max(1, retryAfterSeconds)));
        response.setHeader("Cache-Control", "no-store");
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(
                "{\"status\":429,\"message\":\"Se alcanzó el límite de reportes. Intenta nuevamente más tarde.\"}"
        );
    }

    private static final class ClientWindow {
        private long startedAt;
        private int requests;

        private ClientWindow(long now) {
            this.startedAt = now;
        }

        private synchronized long tryAcquire(long now, long windowNanos, int maxRequests) {
            if (now - startedAt >= windowNanos) {
                startedAt = now;
                requests = 0;
            }
            requests++;
            if (requests <= maxRequests) {
                return 0;
            }
            long remainingNanos = windowNanos - (now - startedAt);
            return Math.max(1, (remainingNanos + 999_999_999L) / 1_000_000_000L);
        }

        private synchronized boolean isExpired(long now, long windowNanos) {
            return now - startedAt >= windowNanos;
        }
    }
}
