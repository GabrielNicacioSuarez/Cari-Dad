package pe.cibertec.meteoro.ai.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import pe.cibertec.meteoro.ai.dto.IncidentAIClassification;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.similarity.service.RelatedReportService;

import java.util.UUID;

/**
 * Ejecuta las tareas costosas de IA fuera del hilo HTTP.
 * Cada operación falla de forma independiente: un fallo de Qwen no impide
 * intentar generar el embedding, y ninguno de los dos elimina el reporte.
 */
@Service
public class IncidentAIAnalysisJob {

    private static final Logger log = LoggerFactory.getLogger(IncidentAIAnalysisJob.class);

    private final IncidentReportRepository repository;
    private final IncidentAIService incidentAIService;
    private final RelatedReportService relatedReportService;

    public IncidentAIAnalysisJob(
            IncidentReportRepository repository,
            IncidentAIService incidentAIService,
            RelatedReportService relatedReportService
    ) {
        this.repository = repository;
        this.incidentAIService = incidentAIService;
        this.relatedReportService = relatedReportService;
    }

    public boolean analyzeNow(UUID reportId) {
        IncidentReport report = repository.findById(reportId).orElse(null);
        if (report == null) {
            log.warn("Se omitió el análisis: el reporte {} ya no existe", reportId);
            return false;
        }

        boolean classified = classify(report);
        boolean indexed = index(report);
        return classified && indexed;
    }

    private boolean classify(IncidentReport report) {
        try {
            IncidentAIClassification classification = incidentAIService.classify(report.getDescription());
            report.applyAiClassification(
                    classification.category(),
                    classification.priority(),
                    classification.summary(),
                    classification.confidence(),
                    incidentAIService.modelName()
            );
            repository.save(report);
            return true;
        } catch (Exception exception) {
            log.warn(
                    "No se pudo clasificar el reporte {} con Ollama. Se conserva su estado actual: {}",
                    report.getId(),
                    exception.getMessage()
            );
            return false;
        }
    }

    private boolean index(IncidentReport report) {
        try {
            relatedReportService.indexReport(report.getId(), report.getDescription());
            return true;
        } catch (Exception exception) {
            log.warn(
                    "No se pudo generar el embedding del reporte {}. Se podrá reintentar mediante backfill: {}",
                    report.getId(),
                    exception.getMessage()
            );
            return false;
        }
    }
}
