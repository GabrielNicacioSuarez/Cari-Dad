package pe.cibertec.meteoro.admin;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.admin.AdminDtos.*;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.report.service.EvidenceStorageService;

import java.time.OffsetDateTime;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class AdminReportService {

    /** Estados que una persona puede asignar; RECEIVED y AI_ANALYZED los fija el sistema. */
    static final Set<ReportStatus> MANUAL_STATUSES = EnumSet.of(
            ReportStatus.UNDER_REVIEW, ReportStatus.VERIFIED, ReportStatus.IN_PROGRESS,
            ReportStatus.RESOLVED, ReportStatus.REJECTED);

    private final IncidentReportRepository repository;
    private final JdbcTemplate jdbc;
    private final EvidenceStorageService evidenceStorageService;

    public AdminReportService(
            IncidentReportRepository repository,
            JdbcTemplate jdbc,
            EvidenceStorageService evidenceStorageService
    ) {
        this.repository = repository;
        this.jdbc = jdbc;
        this.evidenceStorageService = evidenceStorageService;
    }

    @Transactional(readOnly = true)
    public ReportPage list(ReportStatus status, int page, int size) {
        var pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = status == null ? repository.findAll(pageable) : repository.findByStatus(status, pageable);
        Map<ReportStatus, Long> counts = new EnumMap<>(ReportStatus.class);
        for (ReportStatus s : ReportStatus.values()) {
            counts.put(s, repository.countByStatus(s));
        }
        List<ReportSummary> items = result.getContent().stream().map(this::summary).toList();
        return new ReportPage(items, result.getNumber(), result.getSize(), result.getTotalElements(), counts);
    }

    @Transactional(readOnly = true)
    public MapReports map(ReportStatus status, IncidentCategory category) {
        int limit = 500;
        var result = repository.findForMap(status, category,
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<MapReportItem> items = result.getContent().stream()
                .map(r -> new MapReportItem(
                        r.getId(), r.getTrackingCode(), r.getStatus(), r.getDisplayCategory(),
                        r.getDisplayPriority(), r.getLatitude(), r.getLongitude(), r.getCreatedAt()))
                .toList();
        return new MapReports(items, result.getTotalElements(), result.getTotalElements() > items.size());
    }

    @Transactional(readOnly = true)
    public ReportDetail detail(UUID id) {
        IncidentReport r = find(id);
        List<HistoryEntry> history = jdbc.query(
                "SELECT previous_status, new_status, note, actor_reference, changed_at "
                        + "FROM incident_status_history WHERE report_id = ? ORDER BY changed_at DESC",
                (rs, i) -> new HistoryEntry(
                        parse(rs.getString("previous_status")),
                        parse(rs.getString("new_status")),
                        rs.getString("note"),
                        rs.getString("actor_reference"),
                        rs.getObject("changed_at", OffsetDateTime.class)),
                id);
        return new ReportDetail(r.getId(), r.getTrackingCode(), r.getStatus(), r.getDescription(), r.getOccurredAt(),
                r.getLatitude(), r.getLongitude(), r.getAddressReference(),
                r.getSuggestedCategory(), r.getConfirmedCategory(), r.getSuggestedPriority(), r.getConfirmedPriority(),
                r.getAiSummary(), r.getAiConfidence(), r.getAiModel(),
                r.getDecisionNotes(), r.getPublicMessage(), r.getReviewedBy(), r.getReviewedAt(), r.getCreatedAt(), history,
                evidenceStorageService.listMetadata(id));
    }

    @Transactional
    public ReportDetail review(UUID id, ReviewRequest request) {
        validate(request);
        IncidentReport r = find(id);
        ReportStatus previous = r.getStatus();
        String internalNote = blankToNull(request.internalNote());
        String publicMessage = blankToNull(request.publicMessage());
        String reviewer = blankToNull(request.reviewer());
        r.applyReview(request.status(), request.category(), request.priority(), internalNote, publicMessage, reviewer);
        repository.save(r);
        jdbc.update(
                "INSERT INTO incident_status_history (id, report_id, previous_status, new_status, note, actor_reference) "
                        + "VALUES (?, ?, ?, ?, ?, ?)",
                UUID.randomUUID(), id, previous.name(), request.status().name(), internalNote, reviewer);
        return detail(id);
    }

    static void validate(ReviewRequest request) {
        if (!MANUAL_STATUSES.contains(request.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Estado no permitido: " + request.status() + ". Usa UNDER_REVIEW, VERIFIED, IN_PROGRESS, RESOLVED o REJECTED.");
        }
        if ((request.status() == ReportStatus.REJECTED || request.status() == ReportStatus.RESOLVED)
                && blankToNull(request.publicMessage()) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Escribe un mensaje público para el ciudadano al resolver o rechazar el reporte.");
        }
    }

    private IncidentReport find(UUID id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el reporte"));
    }

    private ReportSummary summary(IncidentReport r) {
        String d = r.getDescription();
        return new ReportSummary(r.getId(), r.getTrackingCode(), r.getStatus(), r.getDisplayCategory(),
                r.getDisplayPriority(), d.length() > 140 ? d.substring(0, 140) + "…" : d,
                r.getLatitude(), r.getLongitude(), r.getCreatedAt());
    }

    private static ReportStatus parse(String value) {
        return value == null ? null : ReportStatus.valueOf(value);
    }

    private static String blankToNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
