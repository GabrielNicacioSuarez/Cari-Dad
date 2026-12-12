package pe.cibertec.meteoro.similarity.dto;

import java.util.List;
import java.util.UUID;

public record RelatedReportsResponse(
        UUID reportId,
        String embeddingModel,
        double radiusMeters,
        double timeWindowHours,
        double minSemanticSimilarity,
        List<RelatedReportItem> relatedReports
) {
}
