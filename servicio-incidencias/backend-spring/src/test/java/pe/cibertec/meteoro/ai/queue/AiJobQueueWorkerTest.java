package pe.cibertec.meteoro.ai.queue;

import org.junit.jupiter.api.Test;
import pe.cibertec.meteoro.ai.service.IncidentAIAnalysisJob;

import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.*;

class AiJobQueueWorkerTest {
    @Test
    void marksSuccessfulJobAsCompleted() {
        AiJobQueue queue = mock(AiJobQueue.class);
        IncidentAIAnalysisJob analysis = mock(IncidentAIAnalysisJob.class);
        UUID reportId = UUID.randomUUID();
        when(queue.claimNext()).thenReturn(Optional.of(new ClaimedAiJob(reportId, 1)));
        when(analysis.analyzeNow(reportId)).thenReturn(true);
        new AiJobQueueWorker(queue, analysis).processNext();
        verify(queue).markCompleted(reportId);
        verify(queue, never()).markFailed(any(), anyInt(), anyString());
    }

    @Test
    void schedulesRetryWhenAnalysisFails() {
        AiJobQueue queue = mock(AiJobQueue.class);
        IncidentAIAnalysisJob analysis = mock(IncidentAIAnalysisJob.class);
        UUID reportId = UUID.randomUUID();
        when(queue.claimNext()).thenReturn(Optional.of(new ClaimedAiJob(reportId, 2)));
        when(analysis.analyzeNow(reportId)).thenReturn(false);
        new AiJobQueueWorker(queue, analysis).processNext();
        verify(queue).markFailed(eq(reportId), eq(2), contains("Falló"));
        verify(queue, never()).markCompleted(reportId);
    }
}
