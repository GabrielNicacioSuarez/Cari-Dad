package pe.cibertec.meteoro.admin;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentPriority;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.report.service.EvidenceStorageService;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminReportMapServiceTest {

    @Mock
    private IncidentReportRepository repository;

    @Mock
    private JdbcTemplate jdbc;

    @Mock
    private EvidenceStorageService evidenceStorageService;

    @Test
    void returnsMapPointsUsingTheRequestedFiltersAndCapsThePageAtFiveHundred() {
        var report = mock(IncidentReport.class);
        when(report.getId()).thenReturn(UUID.randomUUID());
        when(report.getTrackingCode()).thenReturn("ABCDEFGH2345");
        when(report.getStatus()).thenReturn(ReportStatus.VERIFIED);
        when(report.getDisplayCategory()).thenReturn(IncidentCategory.FLOODING);
        when(report.getDisplayPriority()).thenReturn(IncidentPriority.HIGH);
        when(report.getLatitude()).thenReturn(-8.08);
        when(report.getLongitude()).thenReturn(-79.05);
        when(report.getCreatedAt()).thenReturn(OffsetDateTime.parse("2026-12-12T18:00:00Z"));

        when(repository.findForMap(eq(ReportStatus.VERIFIED), eq(IncidentCategory.FLOODING), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(report), Pageable.ofSize(500), 501));

        var service = new AdminReportService(repository, jdbc, evidenceStorageService);
        var result = service.map(ReportStatus.VERIFIED, IncidentCategory.FLOODING);

        assertEquals(501, result.total());
        assertTrue(result.truncated());
        assertEquals(1, result.items().size());
        assertEquals(-8.08, result.items().getFirst().latitude());
        assertEquals(-79.05, result.items().getFirst().longitude());
        assertEquals(ReportStatus.VERIFIED, result.items().getFirst().status());

        var pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).findForMap(eq(ReportStatus.VERIFIED), eq(IncidentCategory.FLOODING), pageable.capture());
        assertEquals(500, pageable.getValue().getPageSize());
        assertEquals("createdAt", pageable.getValue().getSort().getOrderFor("createdAt").getProperty());
    }

    @Test
    void returnsAnEmptyMapWhenNoReportsMatchTheFilters() {
        when(repository.findForMap(isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), Pageable.ofSize(500), 0));

        var service = new AdminReportService(repository, jdbc, evidenceStorageService);
        var result = service.map(null, null);

        assertTrue(result.items().isEmpty());
        assertEquals(0, result.total());
        assertFalse(result.truncated());
    }
}
