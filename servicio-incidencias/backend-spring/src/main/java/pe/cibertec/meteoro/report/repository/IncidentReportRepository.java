package pe.cibertec.meteoro.report.repository;

import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface IncidentReportRepository extends JpaRepository<IncidentReport, UUID> {

    Optional<IncidentReport> findByTrackingCode(String trackingCode);

    Page<IncidentReport> findByStatus(ReportStatus status, Pageable pageable);

    long countByStatus(ReportStatus status);

    /** Bloquea el reporte durante la comprobación del máximo de evidencias. */
    @Query(value = "SELECT id FROM incident_reports WHERE id = :reportId FOR UPDATE", nativeQuery = true)
    Optional<UUID> lockExistingReport(@Param("reportId") UUID reportId);

    @Query("""
            SELECT r FROM IncidentReport r
            WHERE (:status IS NULL OR r.status = :status)
              AND (:category IS NULL OR COALESCE(r.confirmedCategory, r.suggestedCategory) = :category)
            """)
    Page<IncidentReport> findForMap(
            @Param("status") ReportStatus status,
            @Param("category") IncidentCategory category,
            Pageable pageable
    );
}
