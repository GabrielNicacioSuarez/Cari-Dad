package pe.cibertec.meteoro.report.dto;

import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentPriority;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateIncidentResponse(
        UUID reportId,
        String trackingCode,
        ReportStatus status,
        IncidentCategory suggestedCategory,
        IncidentPriority suggestedPriority,
        String aiSummary,
        BigDecimal aiConfidence,
        OffsetDateTime createdAt,
        Integer relatedReportsCount
) {
}
