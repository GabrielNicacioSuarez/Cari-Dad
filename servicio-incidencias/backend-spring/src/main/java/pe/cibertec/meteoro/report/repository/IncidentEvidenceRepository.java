package pe.cibertec.meteoro.report.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.cibertec.meteoro.report.domain.IncidentEvidence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class IncidentEvidenceRepository {

    private final JdbcTemplate jdbc;

    public IncidentEvidenceRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int countByReportId(UUID reportId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM incident_evidence WHERE report_id = ?",
                Integer.class,
                reportId
        );
        return count == null ? 0 : count;
    }

    public void save(IncidentEvidence evidence) {
        jdbc.update(
                """
                INSERT INTO incident_evidence
                    (id, report_id, storage_key, original_filename, content_type, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                evidence.id(),
                evidence.reportId(),
                evidence.storageKey(),
                evidence.originalFilename(),
                evidence.contentType(),
                evidence.uploadedAt()
        );
    }

    public List<IncidentEvidence> findAllByReportId(UUID reportId) {
        return jdbc.query(
                """
                SELECT id, report_id, storage_key, original_filename, content_type, uploaded_at
                FROM incident_evidence
                WHERE report_id = ?
                ORDER BY uploaded_at ASC
                """,
                (rs, row) -> map(rs),
                reportId
        );
    }

    public Optional<IncidentEvidence> findByIdAndReportId(UUID evidenceId, UUID reportId) {
        return jdbc.query(
                """
                SELECT id, report_id, storage_key, original_filename, content_type, uploaded_at
                FROM incident_evidence
                WHERE id = ? AND report_id = ?
                """,
                (rs, row) -> map(rs),
                evidenceId,
                reportId
        ).stream().findFirst();
    }

    private IncidentEvidence map(ResultSet rs) throws SQLException {
        return new IncidentEvidence(
                rs.getObject("id", UUID.class),
                rs.getObject("report_id", UUID.class),
                rs.getString("storage_key"),
                rs.getString("original_filename"),
                rs.getString("content_type"),
                rs.getObject("uploaded_at", java.time.OffsetDateTime.class)
        );
    }
}
