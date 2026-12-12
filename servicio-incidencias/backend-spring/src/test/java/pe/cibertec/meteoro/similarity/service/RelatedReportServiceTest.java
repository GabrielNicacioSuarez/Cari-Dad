package pe.cibertec.meteoro.similarity.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pe.cibertec.meteoro.ai.service.EmbeddingService;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.similarity.config.RelatedReportsProperties;
import pe.cibertec.meteoro.similarity.dto.EmbeddingBackfillResponse;
import pe.cibertec.meteoro.similarity.dto.RelatedReportItem;
import pe.cibertec.meteoro.similarity.dto.RelatedReportsResponse;
import pe.cibertec.meteoro.similarity.repository.RelatedCandidate;
import pe.cibertec.meteoro.similarity.repository.ReportEmbeddingRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RelatedReportServiceTest {

    private static final String MODEL = "bge-m3";

    private EmbeddingService embeddingService;
    private ReportEmbeddingRepository embeddingRepository;
    private IncidentReportRepository reportRepository;
    private RelatedReportService service;

    @BeforeEach
    void setUp() {
        embeddingService = mock(EmbeddingService.class);
        embeddingRepository = mock(ReportEmbeddingRepository.class);
        reportRepository = mock(IncidentReportRepository.class);
        when(embeddingService.modelName()).thenReturn(MODEL);

        RelatedReportsProperties properties =
                new RelatedReportsProperties(1000, 72, 0.70, 0.60, 2, 300, 0.60, 0.25, 0.15);
        service = new RelatedReportService(embeddingService, embeddingRepository, reportRepository, properties);
    }

    @Test
    void indexReportStoresTheGeneratedEmbedding() {
        UUID reportId = UUID.randomUUID();
        double[] vector = {0.1, 0.2, 0.3};
        when(embeddingService.embed("Calle inundada")).thenReturn(vector);

        service.indexReport(reportId, "Calle inundada");

        verify(embeddingRepository).upsert(reportId, MODEL, vector);
    }

    @Test
    void findRelatedFiltersAndOrdersByScoreAndRespectsMaxResults() {
        UUID reportId = UUID.randomUUID();
        double[] vector = {1, 0};

        RelatedCandidate veryClose = candidate(new double[]{1, 0}, 50, 1);       // muy parecido y cercano
        RelatedCandidate similarFar = candidate(new double[]{0.95, 0.3}, 600, 30); // parecido, más lejos
        RelatedCandidate unrelated = candidate(new double[]{0, 1}, 10, 0);       // texto distinto
        RelatedCandidate wrongDim = candidate(new double[]{1, 0, 0}, 10, 0);     // otro modelo/dimensión
        RelatedCandidate alsoClose = candidate(new double[]{0.99, 0.1}, 100, 2);

        when(embeddingRepository.findCandidates(eq(reportId), eq(MODEL), anyDouble(), anyDouble(), anyInt()))
                .thenReturn(List.of(similarFar, unrelated, veryClose, wrongDim, alsoClose));

        List<RelatedReportItem> result = service.findRelated(reportId, vector);

        assertEquals(2, result.size());
        assertEquals(veryClose.reportId(), result.get(0).reportId());
        assertEquals(alsoClose.reportId(), result.get(1).reportId());
    }

    @Test
    void findRelatedGeneratesEmbeddingWhenMissing() {
        UUID reportId = UUID.randomUUID();
        IncidentReport report = mock(IncidentReport.class);
        when(report.getId()).thenReturn(reportId);
        when(report.getDescription()).thenReturn("Desborde de desagüe");
        when(reportRepository.findById(reportId)).thenReturn(Optional.of(report));
        when(embeddingRepository.findEmbedding(reportId, MODEL)).thenReturn(Optional.empty());
        when(embeddingService.embed("Desborde de desagüe")).thenReturn(new double[]{1, 0});
        when(embeddingRepository.findCandidates(any(), anyString(), anyDouble(), anyDouble(), anyInt()))
                .thenReturn(List.of());

        RelatedReportsResponse response = service.findRelated(reportId);

        assertEquals(reportId, response.reportId());
        assertEquals(MODEL, response.embeddingModel());
        verify(embeddingRepository).upsert(eq(reportId), eq(MODEL), any());
    }

    @Test
    void findRelatedReturns404ForUnknownReport() {
        UUID reportId = UUID.randomUUID();
        when(reportRepository.findById(reportId)).thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(ResponseStatusException.class, () -> service.findRelated(reportId));
        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void findRelatedReturns503WhenOllamaIsDown() {
        UUID reportId = UUID.randomUUID();
        IncidentReport report = mock(IncidentReport.class);
        when(report.getId()).thenReturn(reportId);
        when(report.getDescription()).thenReturn("Huaico en la vía");
        when(reportRepository.findById(reportId)).thenReturn(Optional.of(report));
        when(embeddingRepository.findEmbedding(reportId, MODEL)).thenReturn(Optional.empty());
        when(embeddingService.embed(anyString())).thenThrow(new IllegalStateException("Connection refused"));

        ResponseStatusException exception =
                assertThrows(ResponseStatusException.class, () -> service.findRelated(reportId));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
        verify(embeddingRepository, never()).upsert(any(), anyString(), any());
    }

    @Test
    void backfillContinuesWhenOneReportFails() {
        UUID ok = UUID.randomUUID();
        UUID failing = UUID.randomUUID();
        IncidentReport okReport = mock(IncidentReport.class);
        IncidentReport failingReport = mock(IncidentReport.class);
        when(okReport.getDescription()).thenReturn("Inundación");
        when(failingReport.getDescription()).thenReturn("Falla");

        when(embeddingRepository.findReportIdsWithoutEmbedding(MODEL, 50)).thenReturn(List.of(ok, failing));
        when(reportRepository.findById(ok)).thenReturn(Optional.of(okReport));
        when(reportRepository.findById(failing)).thenReturn(Optional.of(failingReport));
        when(embeddingService.embed("Inundación")).thenReturn(new double[]{1, 0});
        when(embeddingService.embed("Falla")).thenThrow(new IllegalStateException("timeout"));
        when(embeddingRepository.countReportsWithoutEmbedding(MODEL)).thenReturn(1L);

        EmbeddingBackfillResponse response = service.backfill(50);

        assertEquals(1, response.processed());
        assertEquals(1, response.failed());
        assertEquals(1L, response.remaining());
    }

    private static RelatedCandidate candidate(double[] embedding, double distance, double hours) {
        return new RelatedCandidate(
                UUID.randomUUID(),
                ReportStatus.AI_ANALYZED,
                IncidentCategory.FLOODING,
                "Reporte de prueba",
                OffsetDateTime.parse("2026-12-09T15:00:00Z"),
                distance,
                hours,
                embedding
        );
    }
}
