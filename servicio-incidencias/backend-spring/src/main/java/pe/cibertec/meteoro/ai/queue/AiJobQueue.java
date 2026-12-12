package pe.cibertec.meteoro.ai.queue;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class AiJobQueue {

    private final JdbcTemplate jdbcTemplate;

    public AiJobQueue(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void enqueue(UUID reportId) {
        jdbcTemplate.update("""
                INSERT INTO incident_ai_jobs (report_id, status, attempts, available_at)
                VALUES (?, 'PENDING', 0, NOW())
                ON CONFLICT (report_id) DO NOTHING
                """, reportId);
    }

    /**
     * Reclama un trabajo de forma atómica. SKIP LOCKED permite ejecutar varias
     * instancias del backend sin que procesen el mismo trabajo simultáneamente.
     * Un PROCESSING abandonado durante más de 10 minutos puede recuperarse.
     */
    public Optional<ClaimedAiJob> claimNext() {
        return jdbcTemplate.query("""
                WITH candidate AS (
                    SELECT id
                    FROM incident_ai_jobs
                    WHERE (status = 'PENDING' AND available_at <= NOW())
                       OR (status = 'PROCESSING' AND locked_at < NOW() - INTERVAL '10 minutes')
                    ORDER BY available_at, created_at
                    FOR UPDATE SKIP LOCKED
                    LIMIT 1
                )
                UPDATE incident_ai_jobs job
                   SET status = 'PROCESSING',
                       attempts = job.attempts + 1,
                       locked_at = NOW(),
                       updated_at = NOW()
                  FROM candidate
                 WHERE job.id = candidate.id
                RETURNING job.report_id, job.attempts
                """, (rs, rowNum) -> new ClaimedAiJob(
                rs.getObject("report_id", UUID.class),
                rs.getInt("attempts")
        )).stream().findFirst();
    }

    public void markCompleted(UUID reportId) {
        jdbcTemplate.update("""
                UPDATE incident_ai_jobs
                   SET status = 'COMPLETED', locked_at = NULL,
                       last_error = NULL, updated_at = NOW()
                 WHERE report_id = ? AND status = 'PROCESSING'
                """, reportId);
    }

    public void markFailed(UUID reportId, int attempts, String error) {
        String safeError = error == null ? "Error de análisis no especificado"
                : error.substring(0, Math.min(error.length(), 1500));
        jdbcTemplate.update("""
                UPDATE incident_ai_jobs
                   SET status = CASE WHEN attempts >= 5 THEN 'DEAD' ELSE 'PENDING' END,
                       available_at = NOW() + make_interval(secs =>
                           CASE WHEN attempts >= 5 THEN 0
                                ELSE LEAST(300, (15 * power(2, attempts))::INTEGER) END),
                       locked_at = NULL,
                       last_error = ?,
                       updated_at = NOW()
                 WHERE report_id = ? AND status = 'PROCESSING'
                """, safeError, reportId);
    }
}
