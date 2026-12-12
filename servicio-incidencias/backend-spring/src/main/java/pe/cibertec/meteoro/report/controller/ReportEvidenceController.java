package pe.cibertec.meteoro.report.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import pe.cibertec.meteoro.report.dto.EvidenceMetadata;
import pe.cibertec.meteoro.report.service.EvidenceStorageService;

import java.net.URI;
import java.util.UUID;

/** Carga pública de evidencia asociada al UUID devuelto al crear un reporte. */
@RestController
@RequestMapping("/api/v1/reports/{reportId}/evidence")
public class ReportEvidenceController {

    private final EvidenceStorageService storage;

    public ReportEvidenceController(EvidenceStorageService storage) {
        this.storage = storage;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EvidenceMetadata> upload(
            @PathVariable UUID reportId,
            @RequestPart("file") MultipartFile file
    ) {
        EvidenceMetadata evidence = storage.store(reportId, file);
        URI location = URI.create("/api/v1/admin/reports/" + reportId + "/evidence/" + evidence.id() + "/content");
        return ResponseEntity.created(location).body(evidence);
    }
}
