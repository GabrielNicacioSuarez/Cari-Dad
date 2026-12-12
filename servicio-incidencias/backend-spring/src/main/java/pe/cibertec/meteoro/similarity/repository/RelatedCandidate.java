package pe.cibertec.meteoro.similarity.repository;

import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RelatedCandidate(
        UUID reportId,
        ReportStatus status,
        IncidentCategory category,
        String description,
        OffsetDateTime occurredAt,
        double distanceMeters,
        double hoursApart,
        double[] embedding
) {
}
