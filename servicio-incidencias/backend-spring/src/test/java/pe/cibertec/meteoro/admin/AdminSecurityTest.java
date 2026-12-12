package pe.cibertec.meteoro.admin;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.admin.AdminDtos.ReviewRequest;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import static org.junit.jupiter.api.Assertions.*;

class AdminSecurityTest {

    private int call(AdminAuthFilter filter, String path, String key) throws Exception {
        var request = new MockHttpServletRequest("GET", path);
        request.setRequestURI(path);
        if (key != null) request.addHeader(AdminAuthFilter.HEADER, key);
        var response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void rejectsMissingOrWrongKey() throws Exception {
        var filter = new AdminAuthFilter("secreta");
        assertEquals(401, call(filter, "/api/v1/admin/reports", null));
        assertEquals(401, call(filter, "/api/v1/admin/reports/map", null));
        assertEquals(401, call(filter, "/api/v1/admin/reports/11111111-1111-4111-8111-111111111111/evidence/22222222-2222-4222-8222-222222222222/content", null));
        assertEquals(401, call(filter, "/api/v1/admin/reports", "otra"));
        assertEquals(200, call(filter, "/api/v1/admin/reports", "secreta"));
        assertEquals(200, call(filter, "/api/v1/admin/reports/11111111-1111-4111-8111-111111111111/evidence/22222222-2222-4222-8222-222222222222/content", "secreta"));
    }

    @Test
    void disabledWhenKeyIsNotConfigured() throws Exception {
        assertEquals(503, call(new AdminAuthFilter(""), "/api/v1/admin/reports", ""));
    }

    @Test
    void publicEndpointsStayOpen() throws Exception {
        var filter = new AdminAuthFilter("secreta");
        assertEquals(200, call(filter, "/api/v1/public/reports/MET-1", null));
        assertEquals(200, call(filter, "/api/v1/reports", null));
    }

    @Test
    void reviewRules() {
        assertThrows(ResponseStatusException.class, () -> AdminReportService.validate(
                new ReviewRequest(ReportStatus.RECEIVED, null, null, "x", null, null)));
        assertThrows(ResponseStatusException.class, () -> AdminReportService.validate(
                new ReviewRequest(ReportStatus.REJECTED, null, null, "  ", "Nota interna", null)));
        assertDoesNotThrow(() -> AdminReportService.validate(
                new ReviewRequest(ReportStatus.VERIFIED, null, null, null, "Nota interna", null)));
        assertDoesNotThrow(() -> AdminReportService.validate(
                new ReviewRequest(ReportStatus.RESOLVED, null, null, "Ya se atendió", "Nota interna", null)));
    }
}
