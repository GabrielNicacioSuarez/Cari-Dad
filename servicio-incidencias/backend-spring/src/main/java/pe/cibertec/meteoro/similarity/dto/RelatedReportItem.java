package pe.cibertec.meteoro.similarity.dto;

import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RelatedReportItem(
        UUID reportId,
        ReportStatus status,
        IncidentCategory category,
        String descriptionPreview,
        OffsetDateTime occurredAt,
        long distanceMeters,
        double hoursApart,
        double semanticSimilarity,
        double score
) {
}
