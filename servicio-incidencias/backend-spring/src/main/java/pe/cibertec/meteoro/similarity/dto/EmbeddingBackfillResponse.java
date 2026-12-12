package pe.cibertec.meteoro.similarity.dto;

public record EmbeddingBackfillResponse(
        String embeddingModel,
        int processed,
        int failed,
        long remaining
) {
}
