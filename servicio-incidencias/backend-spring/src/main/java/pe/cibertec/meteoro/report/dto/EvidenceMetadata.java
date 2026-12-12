package pe.cibertec.meteoro.report.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Metadatos seguros para listar evidencias sin exponer rutas internas del almacenamiento. */
public record EvidenceMetadata(
        UUID id,
        String originalFilename,
        String contentType,
        OffsetDateTime uploadedAt
) {
}
