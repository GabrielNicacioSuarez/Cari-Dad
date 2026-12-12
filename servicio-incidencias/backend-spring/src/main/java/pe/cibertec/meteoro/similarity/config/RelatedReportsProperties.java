package pe.cibertec.meteoro.similarity.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Parámetros para sugerir reportes relacionados.
 *
 * @param radiusMeters          radio máximo de búsqueda alrededor del reporte (PostGIS).
 * @param timeWindowHours       diferencia máxima entre la fecha de ambos incidentes.
 * @param minSemanticSimilarity similitud coseno mínima entre embeddings (0 a 1).
 * @param minScore              puntuación combinada mínima para sugerir el reporte.
 * @param maxResults            cantidad máxima de sugerencias devueltas.
 * @param maxCandidates         máximo de candidatos que se leen de la base antes de puntuar.
 * @param semanticWeight        peso de la similitud del texto.
 * @param distanceWeight        peso de la cercanía geográfica.
 * @param timeWeight            peso de la cercanía temporal.
 */
@ConfigurationProperties(prefix = "app.related-reports")
public record RelatedReportsProperties(
        @DefaultValue("1000") double radiusMeters,
        @DefaultValue("72") double timeWindowHours,
        @DefaultValue("0.70") double minSemanticSimilarity,
        @DefaultValue("0.60") double minScore,
        @DefaultValue("5") int maxResults,
        @DefaultValue("300") int maxCandidates,
        @DefaultValue("0.60") double semanticWeight,
        @DefaultValue("0.25") double distanceWeight,
        @DefaultValue("0.15") double timeWeight
) {

    public RelatedReportsProperties {
        if (radiusMeters <= 0 || timeWindowHours <= 0) {
            throw new IllegalArgumentException("El radio y la ventana de tiempo deben ser positivos");
        }
        if (maxResults <= 0 || maxCandidates <= 0) {
            throw new IllegalArgumentException("maxResults y maxCandidates deben ser positivos");
        }
        double totalWeight = semanticWeight + distanceWeight + timeWeight;
        if (semanticWeight < 0 || distanceWeight < 0 || timeWeight < 0 || Math.abs(totalWeight - 1.0) > 1e-6) {
            throw new IllegalArgumentException("Los pesos deben ser no negativos y sumar 1");
        }
    }
}
