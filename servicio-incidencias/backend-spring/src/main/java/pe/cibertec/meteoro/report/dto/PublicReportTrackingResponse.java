package pe.cibertec.meteoro.report.dto;

import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.time.OffsetDateTime;

public record PublicReportTrackingResponse(
        String trackingCode,
        ReportStatus status,
        IncidentCategory category,
        OffsetDateTime createdAt,
        OffsetDateTime lastUpdatedAt,
        String publicNote
) {
}
