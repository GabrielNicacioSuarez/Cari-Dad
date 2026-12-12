package pe.cibertec.meteoro.admin;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.cibertec.meteoro.report.service.EvidenceStorageService;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Lectura de fotografías exclusiva de la administración autenticada. */
@RestController
@RequestMapping("/api/v1/admin/reports/{reportId}/evidence")
public class AdminEvidenceController {

    private final EvidenceStorageService storage;

    public AdminEvidenceController(EvidenceStorageService storage) {
        this.storage = storage;
    }

    @GetMapping("/{evidenceId}/content")
    public ResponseEntity<byte[]> content(
            @PathVariable UUID reportId,
            @PathVariable UUID evidenceId
    ) {
        EvidenceStorageService.EvidenceContent content = storage.loadContent(reportId, evidenceId);
        String extension = "image/png".equals(content.contentType()) ? "png" : "jpg";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(content.contentType()));
        headers.setContentDisposition(ContentDisposition.inline()
                .filename("evidence-" + evidenceId + "." + extension, StandardCharsets.UTF_8)
                .build());
        headers.setCacheControl(CacheControl.noStore());
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
        return ResponseEntity.ok().headers(headers).body(content.bytes());
    }
}
