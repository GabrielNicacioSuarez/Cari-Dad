package pe.cibertec.meteoro.similarity.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.StringJoiner;
import java.util.UUID;

/**
 * Acceso JDBC a la tabla incident_report_embeddings.
 * Se usa JDBC en lugar de JPA porque el vector es un arreglo de PostgreSQL y las
 * consultas de candidatos dependen de funciones de PostGIS.
 */
@Repository
public class ReportEmbeddingRepository {

    private static final String UPSERT_SQL = """
            INSERT INTO incident_report_embeddings (report_id, model_name, dimensions, embedding)
            VALUES (?, ?, ?, CAST(? AS DOUBLE PRECISION[]))
            ON CONFLICT (report_id) DO UPDATE
               SET model_name = EXCLUDED.model_name,
                   dimensions = EXCLUDED.dimensions,
                   embedding = EXCLUDED.embedding,
                   updated_at = NOW()
            """;

    private static final String FIND_EMBEDDING_SQL = """
            SELECT embedding
              FROM incident_report_embeddings
             WHERE report_id = ? AND model_name = ?
            """;

    // Primero PostGIS y la fecha reducen los candidatos; luego el backend calcula
    // la similitud del texto solo sobre ese grupo pequeño.
    private static final String FIND_CANDIDATES_SQL = """
            SELECT r.id,
                   r.status,
                   COALESCE(r.confirmed_category, r.suggested_category) AS category,
                   r.description,
                   COALESCE(r.occurred_at, r.created_at) AS event_at,
                   ST_Distance(r.location, t.location) AS distance_m,
                   ABS(EXTRACT(EPOCH FROM (
                       COALESCE(r.occurred_at, r.created_at) - COALESCE(t.occurred_at, t.created_at)
                   ))) / 3600.0 AS hours_apart,
                   e.embedding
              FROM incident_reports t
              JOIN incident_reports r ON r.id <> t.id
              JOIN incident_report_embeddings e ON e.report_id = r.id
             WHERE t.id = ?
               AND e.model_name = ?
               AND r.status <> 'REJECTED'
               AND ST_DWithin(r.location, t.location, ?)
               AND ABS(EXTRACT(EPOCH FROM (
                       COALESCE(r.occurred_at, r.created_at) - COALESCE(t.occurred_at, t.created_at)
                   ))) <= ? * 3600.0
             ORDER BY distance_m
             LIMIT ?
            """;

    private static final String MISSING_EMBEDDINGS_SQL = """
            SELECT r.id
              FROM incident_reports r
              LEFT JOIN incident_report_embeddings e
                ON e.report_id = r.id AND e.model_name = ?
             WHERE e.report_id IS NULL
             ORDER BY r.created_at
             LIMIT ?
            """;

    private static final String COUNT_MISSING_SQL = """
            SELECT COUNT(*)
              FROM incident_reports r
              LEFT JOIN incident_report_embeddings e
                ON e.report_id = r.id AND e.model_name = ?
             WHERE e.report_id IS NULL
            """;

    private final JdbcTemplate jdbcTemplate;

    public ReportEmbeddingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void upsert(UUID reportId, String model, double[] embedding) {
        jdbcTemplate.update(UPSERT_SQL, reportId, model, embedding.length, toPgArrayLiteral(embedding));
    }

    public Optional<double[]> findEmbedding(UUID reportId, String model) {
        List<double[]> rows = jdbcTemplate.query(
                FIND_EMBEDDING_SQL,
                (rs, rowNum) -> readVector(rs, "embedding"),
                reportId,
                model
        );
        return rows.stream().findFirst();
    }

    public List<RelatedCandidate> findCandidates(
            UUID reportId,
            String model,
            double radiusMeters,
            double timeWindowHours,
            int limit
    ) {
        return jdbcTemplate.query(
                FIND_CANDIDATES_SQL,
                (rs, rowNum) -> new RelatedCandidate(
                        rs.getObject("id", UUID.class),
                        ReportStatus.valueOf(rs.getString("status")),
                        toCategory(rs.getString("category")),
                        rs.getString("description"),
                        rs.getObject("event_at", OffsetDateTime.class),
                        rs.getDouble("distance_m"),
                        rs.getDouble("hours_apart"),
                        readVector(rs, "embedding")
                ),
                reportId,
                model,
                radiusMeters,
                timeWindowHours,
                limit
        );
    }

    public List<UUID> findReportIdsWithoutEmbedding(String model, int limit) {
        return jdbcTemplate.query(
                MISSING_EMBEDDINGS_SQL,
                (rs, rowNum) -> rs.getObject("id", UUID.class),
                model,
                limit
        );
    }

    public long countReportsWithoutEmbedding(String model) {
        Long count = jdbcTemplate.queryForObject(COUNT_MISSING_SQL, Long.class, model);
        return count == null ? 0 : count;
    }

    static String toPgArrayLiteral(double[] vector) {
        StringJoiner joiner = new StringJoiner(",", "{", "}");
        for (double value : vector) {
            joiner.add(Double.toString(value));
        }
        return joiner.toString();
    }

    private static double[] readVector(ResultSet rs, String column) throws SQLException {
        Array array = rs.getArray(column);
        if (array == null) {
            return new double[0];
        }
        try {
            Object[] values = (Object[]) array.getArray();
            double[] vector = new double[values.length];
            for (int i = 0; i < values.length; i++) {
                vector[i] = ((Number) values[i]).doubleValue();
            }
            return vector;
        } finally {
            array.free();
        }
    }

    private static IncidentCategory toCategory(String value) {
        return value == null ? null : IncidentCategory.valueOf(value);
    }
}
