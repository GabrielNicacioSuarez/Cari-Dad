package pe.cibertec.meteoro.ai.queue;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import pe.cibertec.meteoro.ai.service.IncidentAIAnalysisJob;

@Component
public class AiJobQueueWorker {

    private static final Logger log = LoggerFactory.getLogger(AiJobQueueWorker.class);

    private final AiJobQueue queue;
    private final IncidentAIAnalysisJob analysisJob;

    public AiJobQueueWorker(AiJobQueue queue, IncidentAIAnalysisJob analysisJob) {
        this.queue = queue;
        this.analysisJob = analysisJob;
    }

    @Scheduled(fixedDelayString = "${app.ai.queue-poll-ms:2000}")
    public void processNext() {
        queue.claimNext().ifPresent(job -> {
            try {
                boolean completed = analysisJob.analyzeNow(job.reportId());
                if (completed) {
                    queue.markCompleted(job.reportId());
                } else {
                    queue.markFailed(job.reportId(), job.attempts(),
                            "Falló la clasificación Qwen3 o la generación del embedding BGE-M3.");
                }
            } catch (Exception exception) {
                log.error("Falló el trabajo de IA para el reporte {}", job.reportId(), exception);
                queue.markFailed(job.reportId(), job.attempts(), exception.getMessage());
            }
        });
    }
}
