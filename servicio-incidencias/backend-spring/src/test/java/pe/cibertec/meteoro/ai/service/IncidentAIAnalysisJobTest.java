package pe.cibertec.meteoro.ai.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pe.cibertec.meteoro.ai.dto.IncidentAIClassification;
import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentPriority;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.similarity.service.RelatedReportService;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class IncidentAIAnalysisJobTest {

    private IncidentReportRepository repository;
    private IncidentAIService aiService;
    private RelatedReportService relatedReportService;
    private IncidentAIAnalysisJob job;

    @BeforeEach
    void setUp() {
        repository = mock(IncidentReportRepository.class);
        aiService = mock(IncidentAIService.class);
        relatedReportService = mock(RelatedReportService.class);
        job = new IncidentAIAnalysisJob(repository, aiService, relatedReportService);
    }

    @Test
    void savesAiClassificationAndIndexesEmbedding() {
        IncidentReport report = report();
        UUID id = report.getId();
        when(repository.findById(id)).thenReturn(Optional.of(report));
        when(aiService.classify(report.getDescription())).thenReturn(new IncidentAIClassification(
                IncidentCategory.FLOODING,
                IncidentPriority.HIGH,
                "Agua acumulada por lluvias.",
                new BigDecimal("0.91")
        ));
        when(aiService.modelName()).thenReturn("qwen3:4b");
        when(repository.save(any(IncidentReport.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(relatedReportService.indexReport(id, report.getDescription())).thenReturn(new double[]{0.1, 0.2});

        assertTrue(job.analyzeNow(id));

        verify(repository).save(report);
        verify(relatedReportService).indexReport(id, report.getDescription());
    }

    @Test
    void keepsReportAndStillAttemptsEmbeddingWhenAiFails() {
        IncidentReport report = report();
        UUID id = report.getId();
        when(repository.findById(id)).thenReturn(Optional.of(report));
        when(aiService.classify(report.getDescription())).thenThrow(new IllegalStateException("Ollama offline"));
        when(relatedReportService.indexReport(id, report.getDescription())).thenReturn(new double[]{0.1, 0.2});

        assertFalse(job.analyzeNow(id));

        verify(repository, never()).save(any(IncidentReport.class));
        verify(relatedReportService).indexReport(id, report.getDescription());
    }

    @Test
    void skipsMissingReport() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());

        assertFalse(job.analyzeNow(id));

        verifyNoInteractions(aiService, relatedReportService);
    }

    private static IncidentReport report() {
        return new IncidentReport(
                "TRACK123",
                "Hay agua acumulada en varias calles por la lluvia.",
                OffsetDateTime.now(),
                -8.11,
                -79.02,
                "Centro de Trujillo"
        );
    }
}
