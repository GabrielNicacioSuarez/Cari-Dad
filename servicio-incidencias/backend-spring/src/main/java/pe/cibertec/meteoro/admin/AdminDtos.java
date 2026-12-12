package pe.cibertec.meteoro.admin;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentPriority;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import pe.cibertec.meteoro.report.dto.EvidenceMetadata;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record ReportSummary(
            UUID id,
            String trackingCode,
            ReportStatus status,
            IncidentCategory category,
            IncidentPriority priority,
            String descriptionPreview,
            Double latitude,
            Double longitude,
            OffsetDateTime createdAt
    ) {
    }

    public record ReportPage(List<ReportSummary> items, int page, int size, long total, Map<ReportStatus, Long> countsByStatus) {
    }

    /** Datos mínimos necesarios para representar marcadores en el mapa administrativo. */
    public record MapReportItem(
            UUID id,
            String trackingCode,
            ReportStatus status,
            IncidentCategory category,
            IncidentPriority priority,
            Double latitude,
            Double longitude,
            OffsetDateTime createdAt
    ) {
    }

    public record MapReports(List<MapReportItem> items, long total, boolean truncated) {
    }

    public record HistoryEntry(ReportStatus previousStatus, ReportStatus newStatus, String note, String actor, OffsetDateTime changedAt) {
    }

    public record ReportDetail(
            UUID id,
            String trackingCode,
            ReportStatus status,
            String description,
            OffsetDateTime occurredAt,
            Double latitude,
            Double longitude,
            String addressReference,
            IncidentCategory suggestedCategory,
            IncidentCategory confirmedCategory,
            IncidentPriority suggestedPriority,
            IncidentPriority confirmedPriority,
            String aiSummary,
            BigDecimal aiConfidence,
            String aiModel,
            String decisionNotes,
            String publicMessage,
            String reviewedBy,
            OffsetDateTime reviewedAt,
            OffsetDateTime createdAt,
            List<HistoryEntry> history,
            List<EvidenceMetadata> evidence
    ) {
    }

    public record ReviewRequest(
            @NotNull ReportStatus status,
            IncidentCategory category,
            IncidentPriority priority,
            @Size(max = 1000) String publicMessage,
            @Size(max = 1000) String internalNote,
            @Size(max = 120) String reviewer
    ) {
    }
}
