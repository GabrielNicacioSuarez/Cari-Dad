package pe.cibertec.meteoro.report.domain;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Registro de metadatos de una fotografía almacenada fuera de la base de datos. */
public record IncidentEvidence(
        UUID id,
        UUID reportId,
        String storageKey,
        String originalFilename,
        String contentType,
        OffsetDateTime uploadedAt
) {
}
