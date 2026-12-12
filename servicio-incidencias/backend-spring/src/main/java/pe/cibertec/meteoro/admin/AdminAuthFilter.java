package pe.cibertec.meteoro.admin;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Protege /api/v1/admin/** con una clave compartida enviada en el encabezado X-Admin-Key.
 * Si ADMIN_API_KEY no está configurada, el panel queda deshabilitado (503): nunca queda abierto por omisión.
 */
@Component
public class AdminAuthFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Admin-Key";
    private static final String PREFIX = "/api/v1/admin";

    private final String adminKey;

    public AdminAuthFilter(@Value("${app.admin.api-key:}") String adminKey) {
        this.adminKey = adminKey == null ? "" : adminKey.trim();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(path.equals(PREFIX) || path.startsWith(PREFIX + "/"));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {
        if (adminKey.isEmpty()) {
            reject(response, 503, "Panel deshabilitado: define ADMIN_API_KEY en el servidor.");
            return;
        }
        if (!matches(request.getHeader(HEADER))) {
            reject(response, 401, "Clave de administración incorrecta o ausente.");
            return;
        }
        chain.doFilter(request, response);
    }

    boolean matches(String provided) {
        if (provided == null) {
            return false;
        }
        return MessageDigest.isEqual(
                provided.getBytes(StandardCharsets.UTF_8),
                adminKey.getBytes(StandardCharsets.UTF_8)
        );
    }

    private void reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"message\":\"" + message + "\"}");
    }
}
