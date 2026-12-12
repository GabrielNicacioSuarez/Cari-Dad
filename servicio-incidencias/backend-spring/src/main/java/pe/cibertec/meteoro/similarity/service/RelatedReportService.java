package pe.cibertec.meteoro.similarity.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.ai.service.EmbeddingService;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.similarity.config.RelatedReportsProperties;
import pe.cibertec.meteoro.similarity.domain.RelatedReportScorer;
import pe.cibertec.meteoro.similarity.domain.VectorMath;
import pe.cibertec.meteoro.similarity.dto.EmbeddingBackfillResponse;
import pe.cibertec.meteoro.similarity.dto.RelatedReportItem;
import pe.cibertec.meteoro.similarity.dto.RelatedReportsResponse;
import pe.cibertec.meteoro.similarity.repository.RelatedCandidate;
import pe.cibertec.meteoro.similarity.repository.ReportEmbeddingRepository;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Sugiere reportes posiblemente relacionados combinando:
 * similitud semántica (BGE-M3), distancia (PostGIS) y cercanía temporal.
 * Nunca elimina ni oculta reportes: solo devuelve sugerencias para revisión humana.
 */
@Service
public class RelatedReportService {

    private static final Logger log = LoggerFactory.getLogger(RelatedReportService.class);
    private static final int PREVIEW_LENGTH = 160;
    private static final int MAX_BACKFILL_BATCH = 200;

    private final EmbeddingService embeddingService;
    private final ReportEmbeddingRepository embeddingRepository;
    private final IncidentReportRepository reportRepository;
    private final RelatedReportsProperties properties;
    private final RelatedReportScorer scorer;

    public RelatedReportService(
            EmbeddingService embeddingService,
            ReportEmbeddingRepository embeddingRepository,
            IncidentReportRepository reportRepository,
            RelatedReportsProperties properties
    ) {
        this.embeddingService = embeddingService;
        this.embeddingRepository = embeddingRepository;
        this.reportRepository = reportRepository;
        this.properties = properties;
        this.scorer = new RelatedReportScorer(properties);
    }

    /**
     * Genera y guarda el embedding del reporte. Lanza excepción si Ollama falla;
     * quien llama decide si eso debe interrumpir el flujo.
     */
    public double[] indexReport(UUID reportId, String description) {
        double[] vector = embeddingService.embed(description);
        embeddingRepository.upsert(reportId, embeddingService.modelName(), vector);
        return vector;
    }

    public List<RelatedReportItem> findRelated(UUID reportId, double[] vector) {
        List<RelatedCandidate> candidates = embeddingRepository.findCandidates(
                reportId,
                embeddingService.modelName(),
                properties.radiusMeters(),
                properties.timeWindowHours(),
                properties.maxCandidates()
        );

        return candidates.stream()
                .filter(candidate -> candidate.embedding().length == vector.length)
                .map(candidate -> toItem(candidate, vector))
                .flatMap(Optional::stream)
                .sorted(Comparator.comparingDouble(RelatedReportItem::score).reversed())
                .limit(properties.maxResults())
                .toList();
    }

    public RelatedReportsResponse findRelated(UUID reportId) {
        IncidentReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el reporte solicitado"
                ));

        double[] vector = embeddingRepository.findEmbedding(reportId, embeddingService.modelName())
                .orElseGet(() -> indexOrFail(report));

        return new RelatedReportsResponse(
                reportId,
                embeddingService.modelName(),
                properties.radiusMeters(),
                properties.timeWindowHours(),
                properties.minSemanticSimilarity(),
                findRelated(reportId, vector)
        );
    }

    /**
     * Genera embeddings para reportes que aún no los tienen (por ejemplo, los creados
     * antes de esta funcionalidad o cuando Ollama no estaba disponible).
     */
    public EmbeddingBackfillResponse backfill(int requestedLimit) {
        int limit = Math.max(1, Math.min(requestedLimit, MAX_BACKFILL_BATCH));
        String model = embeddingService.modelName();
        List<UUID> pending = embeddingRepository.findReportIdsWithoutEmbedding(model, limit);

        int processed = 0;
        int failed = 0;
        for (UUID reportId : pending) {
            Optional<IncidentReport> report = reportRepository.findById(reportId);
            if (report.isEmpty()) {
                continue;
            }
            try {
                indexReport(reportId, report.get().getDescription());
                processed++;
            } catch (Exception exception) {
                failed++;
                log.warn("No se pudo generar el embedding del reporte {}: {}", reportId, exception.getMessage());
            }
        }

        return new EmbeddingBackfillResponse(
                model,
                processed,
                failed,
                embeddingRepository.countReportsWithoutEmbedding(model)
        );
    }

    private double[] indexOrFail(IncidentReport report) {
        try {
            return indexReport(report.getId(), report.getDescription());
        } catch (Exception exception) {
            log.warn("No se pudo generar el embedding del reporte {}: {}", report.getId(), exception.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "El servicio de embeddings no está disponible. Intente nuevamente más tarde."
            );
        }
    }

    private Optional<RelatedReportItem> toItem(RelatedCandidate candidate, double[] vector) {
        double semantic = VectorMath.cosineSimilarity(vector, candidate.embedding());
        return scorer.score(semantic, candidate.distanceMeters(), candidate.hoursApart())
                .map(score -> new RelatedReportItem(
                        candidate.reportId(),
                        candidate.status(),
                        candidate.category(),
                        preview(candidate.description()),
                        candidate.occurredAt(),
                        Math.round(candidate.distanceMeters()),
                        round(candidate.hoursApart(), 1),
                        round(semantic, 4),
                        round(score, 4)
                ));
    }

    private static String preview(String description) {
        if (description == null || description.length() <= PREVIEW_LENGTH) {
            return description;
        }
        return description.substring(0, PREVIEW_LENGTH).trim() + "…";
    }

    private static double round(double value, int decimals) {
        double factor = Math.pow(10, decimals);
        return Math.round(value * factor) / factor;
    }
}
