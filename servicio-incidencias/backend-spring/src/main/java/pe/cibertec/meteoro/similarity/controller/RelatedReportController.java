package pe.cibertec.meteoro.similarity.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.cibertec.meteoro.similarity.dto.EmbeddingBackfillResponse;
import pe.cibertec.meteoro.similarity.dto.RelatedReportsResponse;
import pe.cibertec.meteoro.similarity.service.RelatedReportService;

import java.util.UUID;

/**
 * Endpoints administrativos de reportes relacionados.
 * Protegidos por AdminAuthFilter (clave ADMIN_API_KEY).
 */
@RestController
@RequestMapping("/api/v1/admin/reports")
public class RelatedReportController {

    private final RelatedReportService service;

    public RelatedReportController(RelatedReportService service) {
        this.service = service;
    }

    @GetMapping("/{reportId}/related")
    public ResponseEntity<RelatedReportsResponse> getRelatedReports(@PathVariable UUID reportId) {
        return ResponseEntity.ok(service.findRelated(reportId));
    }

    @PostMapping("/embeddings/backfill")
    public ResponseEntity<EmbeddingBackfillResponse> backfillEmbeddings(
            @RequestParam(defaultValue = "50") int limit
    ) {
        return ResponseEntity.ok(service.backfill(limit));
    }
}
