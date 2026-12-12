package pe.cibertec.meteoro.ai.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import pe.cibertec.meteoro.ai.client.OllamaClient;

import java.util.List;

/**
 * Genera embeddings semánticos de los reportes con BGE-M3 a través de Ollama.
 */
@Service
public class EmbeddingService {

    private final OllamaClient ollamaClient;
    private final String model;

    public EmbeddingService(
            OllamaClient ollamaClient,
            @Value("${app.ollama.embedding-model:bge-m3}") String model
    ) {
        this.ollamaClient = ollamaClient;
        this.model = model;
    }

    public double[] embed(String text) {
        if (!StringUtils.hasText(text)) {
            throw new IllegalArgumentException("No se puede generar un embedding de un texto vacío");
        }

        List<double[]> vectors = ollamaClient.embed(model, List.of(text.trim()));
        double[] vector = vectors.getFirst();
        validate(vector);
        return vector;
    }

    public String modelName() {
        return model;
    }

    private void validate(double[] vector) {
        boolean hasNonZero = false;
        for (double value : vector) {
            if (!Double.isFinite(value)) {
                throw new IllegalStateException("El embedding contiene valores no finitos");
            }
            if (value != 0.0) {
                hasNonZero = true;
            }
        }
        if (!hasNonZero) {
            throw new IllegalStateException("El embedding devuelto es un vector nulo");
        }
    }
}
