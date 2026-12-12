package pe.cibertec.meteoro.admin;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.cibertec.meteoro.admin.AdminDtos.*;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import pe.cibertec.meteoro.report.domain.IncidentCategory;

import java.util.UUID;

/** Panel de revisión. La autenticación la resuelve AdminAuthFilter. */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminReportController {

    private final AdminReportService service;

    public AdminReportController(AdminReportService service) {
        this.service = service;
    }

    /** Sirve para que el panel compruebe la clave al iniciar sesión. */
    @GetMapping("/session")
    public ResponseEntity<Void> session() {
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports")
    public ReportPage list(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.list(status, page, size);
    }

    /** Ubicaciones exactas: endpoint exclusivo de administración protegido por AdminAuthFilter. */
    @GetMapping("/reports/map")
    public MapReports map(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(required = false) IncidentCategory category
    ) {
        return service.map(status, category);
    }

    @GetMapping("/reports/{id}")
    public ReportDetail detail(@PathVariable UUID id) {
        return service.detail(id);
    }

    @PatchMapping("/reports/{id}/review")
    public ReportDetail review(@PathVariable UUID id, @Valid @RequestBody ReviewRequest request) {
        return service.review(id, request);
    }
}
