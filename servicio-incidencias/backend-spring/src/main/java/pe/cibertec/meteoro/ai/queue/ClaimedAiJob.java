package pe.cibertec.meteoro.ai.queue;

import java.util.UUID;

public record ClaimedAiJob(UUID reportId, int attempts) {
}
