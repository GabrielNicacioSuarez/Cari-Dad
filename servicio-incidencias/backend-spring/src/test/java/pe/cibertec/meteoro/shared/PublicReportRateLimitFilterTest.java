package pe.cibertec.meteoro.shared;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PublicReportRateLimitFilterTest {

    private static final long SECOND = 1_000_000_000L;

    private int call(
            PublicReportRateLimitFilter filter,
            String method,
            String path,
            String remoteAddress
    ) throws Exception {
        var request = new MockHttpServletRequest(method, path);
        request.setRequestURI(path);
        request.setRemoteAddr(remoteAddress);
        var response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void limitsOnlyPublicReportCreationPerClientIp() throws Exception {
        var ticker = new AtomicLong(0);
        var filter = new PublicReportRateLimitFilter(2, 60, ticker::get);

        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));
        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));
        assertEquals(429, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));
        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.11"));

        assertEquals(200, call(filter, "GET", "/api/v1/reports", "192.0.2.10"));
        assertEquals(200, call(filter, "GET", "/api/v1/public/reports/ABC123", "192.0.2.10"));
    }

    @Test
    void appliesTheSamePerIpLimitToEvidenceUploads() throws Exception {
        var ticker = new AtomicLong(0);
        var filter = new PublicReportRateLimitFilter(1, 60, ticker::get);
        String reportId = "a4b7a1b2-c3d4-4e5f-8a9b-0123456789ab";

        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.20"));
        assertEquals(429, call(filter, "POST", "/api/v1/reports/" + reportId + "/evidence", "192.0.2.20"));
        assertEquals(200, call(filter, "POST", "/api/v1/reports/" + reportId + "/evidence", "192.0.2.21"));
        assertEquals(200, call(filter, "POST", "/api/v1/reports/not-a-uuid/evidence", "192.0.2.20"));
    }

    @Test
    void allowsRequestsAgainAfterTheWindowExpires() throws Exception {
        var ticker = new AtomicLong(0);
        var filter = new PublicReportRateLimitFilter(1, 60, ticker::get);

        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));
        assertEquals(429, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));

        ticker.set(60 * SECOND);
        assertEquals(200, call(filter, "POST", "/api/v1/reports", "192.0.2.10"));
    }
}
