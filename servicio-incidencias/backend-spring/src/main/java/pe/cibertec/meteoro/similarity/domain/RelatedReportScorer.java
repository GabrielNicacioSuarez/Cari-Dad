package pe.cibertec.meteoro.similarity.domain;

import pe.cibertec.meteoro.similarity.config.RelatedReportsProperties;

import java.util.Optional;

/**
 * Combina similitud de texto, distancia y diferencia de tiempo en una sola puntuación.
 * La puntuación sirve para ordenar sugerencias; no decide por sí sola que dos reportes
 * sean el mismo incidente.
 */
public class RelatedReportScorer {

    private final RelatedReportsProperties properties;

    public RelatedReportScorer(RelatedReportsProperties properties) {
        this.properties = properties;
    }

    public Optional<Double> score(double semanticSimilarity, double distanceMeters, double hoursApart) {
        if (semanticSimilarity < properties.minSemanticSimilarity()
                || distanceMeters > properties.radiusMeters()
                || hoursApart > properties.timeWindowHours()) {
            return Optional.empty();
        }

        double distanceScore = 1.0 - clamp(distanceMeters / properties.radiusMeters());
        double timeScore = 1.0 - clamp(hoursApart / properties.timeWindowHours());
        double semanticScore = clamp(semanticSimilarity);

        double combined = properties.semanticWeight() * semanticScore
                + properties.distanceWeight() * distanceScore
                + properties.timeWeight() * timeScore;

        return combined >= properties.minScore() ? Optional.of(combined) : Optional.empty();
    }

    private static double clamp(double value) {
        return Math.max(0.0, Math.min(1.0, value));
    }
}
