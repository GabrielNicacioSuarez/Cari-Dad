package pe.cibertec.meteoro.report.service;

import pe.cibertec.meteoro.ai.queue.AiJobQueue;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.dto.CreateIncidentRequest;
import pe.cibertec.meteoro.report.dto.CreateIncidentResponse;
import pe.cibertec.meteoro.report.dto.PublicReportTrackingResponse;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentReportService {

    private final IncidentReportRepository repository;
    private final TrackingCodeGenerator trackingCodeGenerator;
    private final AiJobQueue aiJobQueue;

    public IncidentReportService(
            IncidentReportRepository repository,
            TrackingCodeGenerator trackingCodeGenerator,
            AiJobQueue aiJobQueue
    ) {
        this.repository = repository;
        this.trackingCodeGenerator = trackingCodeGenerator;
        this.aiJobQueue = aiJobQueue;
    }

    /**
     * Persiste el reporte antes de encolar el análisis. El POST no espera a Ollama:
     * el ciudadano recibe inmediatamente su código y puede consultar el estado.
     * La tarea asíncrona vuelve a cargar la entidad en su propio contexto de persistencia.
     */
    @Transactional
    public CreateIncidentResponse create(CreateIncidentRequest request) {
        IncidentReport report = new IncidentReport(
                trackingCodeGenerator.generate(),
                request.description().trim(),
                request.occurredAt(),
                request.location().latitude(),
                request.location().longitude(),
                normalizeOptionalText(request.addressReference())
        );

        IncidentReport saved = repository.saveAndFlush(report);

        // La fila de la cola se confirma junto con el reporte: no hay ventana
        // en la que se guarde la incidencia pero se pierda el trabajo pendiente.
        // JDBC necesita la fila de JPA antes de insertar la referencia de la cola.
        repository.flush();
        aiJobQueue.enqueue(saved.getId());

        return new CreateIncidentResponse(
                saved.getId(),
                saved.getTrackingCode(),
                saved.getStatus(),
                saved.getSuggestedCategory(),
                saved.getSuggestedPriority(),
                saved.getAiSummary(),
                saved.getAiConfidence(),
                saved.getCreatedAt(),
                null
        );
    }

    @Transactional(readOnly = true)
    public PublicReportTrackingResponse findPublicTracking(String trackingCode) {
        IncidentReport report = repository.findByTrackingCode(trackingCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró un reporte con ese código de seguimiento"
                ));

        return new PublicReportTrackingResponse(
                report.getTrackingCode(),
                report.getStatus(),
                report.getDisplayCategory(),
                report.getCreatedAt(),
                report.getUpdatedAt(),
                report.getPublicMessage()
        );
    }

    private String normalizeOptionalText(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}

