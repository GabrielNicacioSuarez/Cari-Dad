package pe.cibertec.meteoro.ai.service;

import pe.cibertec.meteoro.ai.client.OllamaClient;
import pe.cibertec.meteoro.ai.dto.IncidentAIClassification;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;

@Service
public class IncidentAIService {

    private static final String SYSTEM_PROMPT = """
            Eres un asistente que clasifica reportes ciudadanos sobre incidencias relacionadas
            con lluvias intensas y posibles efectos del Fenómeno El Niño en Perú.

            Debes responder exclusivamente con un objeto JSON válido, sin Markdown ni texto adicional,
            con estas cuatro propiedades:
            {
              "category": "UNA_CATEGORIA_DEL_CATALOGO",
              "priority": "UNA_PRIORIDAD_DEL_CATALOGO",
              "summary": "Resumen breve en español",
              "confidence": 0.0
            }

            Categorías permitidas:
            FLOODING, LANDSLIDE, SEWER_OVERFLOW, ROAD_BLOCKED,
            INFRASTRUCTURE_DAMAGE, PUBLIC_SERVICES_AFFECTED, OTHER.

            Prioridades orientativas permitidas:
            LOW, MEDIUM, HIGH, CRITICAL.

            Criterios:
            - FLOODING: aniego, acumulación o desborde de agua por lluvias o inundación.
            - LANDSLIDE: huaico, deslizamiento o caída de lodo, tierra o rocas.
            - SEWER_OVERFLOW: desborde o colapso de desagüe o alcantarillado.
            - ROAD_BLOCKED: vía bloqueada o intransitable por una obstrucción.
            - INFRASTRUCTURE_DAMAGE: daño físico reportado en viviendas, puentes u otra infraestructura.
            - PUBLIC_SERVICES_AFFECTED: interrupción o afectación de agua, electricidad u otro servicio público.
            - OTHER: información insuficiente o una incidencia que no encaja en las categorías anteriores.

            La prioridad es una sugerencia para organizar la revisión, no una evaluación oficial del riesgo.
            No inventes personas afectadas, daños, causas, lugares ni consecuencias que el texto no mencione.
            No asignes CRITICAL solo porque aparezca la palabra inundación. Reserva esa opción para una
            descripción explícita de peligro inmediato para personas. Ante información insuficiente,
            utiliza OTHER y LOW o MEDIUM según lo descrito.
            confidence debe ser un número entre 0 y 1 que exprese tu confianza orientativa en la clasificación.
            El resumen debe ser breve, objetivo y no añadir hechos que no estén en el reporte.
            """;

    private final OllamaClient ollamaClient;
    private final ObjectMapper objectMapper;
    private final String model;

    public IncidentAIService(
            OllamaClient ollamaClient,
            ObjectMapper objectMapper,
            @Value("${app.ollama.chat-model:qwen3:4b}") String model
    ) {
        this.ollamaClient = ollamaClient;
        this.objectMapper = objectMapper;
        this.model = model;
    }

    public IncidentAIClassification classify(String description) {
        String rawContent = ollamaClient.chatJson(
                model,
                SYSTEM_PROMPT,
                "Clasifica el siguiente reporte ciudadano. Devuelve únicamente el JSON solicitado:\n\n"
                        + description
        );

        IncidentAIClassification result = parseResult(rawContent);
        validateResult(result);
        return result;
    }

    private IncidentAIClassification parseResult(String content) {
        String json = extractJson(content);
        try {
            return objectMapper.readValue(json, IncidentAIClassification.class);
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "No se pudo interpretar el JSON de clasificación devuelto por Ollama",
                    exception
            );
        }
    }

    private String extractJson(String content) {
        String cleaned = content.trim();

        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceFirst("^```(?:json)?\\s*", "");
            cleaned = cleaned.replaceFirst("\\s*```$", "");
        }

        int firstBrace = cleaned.indexOf('{');
        int lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace < 0 || lastBrace <= firstBrace) {
            throw new IllegalStateException("Ollama no devolvió un objeto JSON reconocible");
        }

        return cleaned.substring(firstBrace, lastBrace + 1);
    }

    private void validateResult(IncidentAIClassification result) {
        if (result == null
                || result.category() == null
                || result.priority() == null
                || !StringUtils.hasText(result.summary())
                || result.confidence() == null
                || result.confidence().compareTo(BigDecimal.ZERO) < 0
                || result.confidence().compareTo(BigDecimal.ONE) > 0) {
            throw new IllegalStateException("La clasificación de IA contiene campos inválidos");
        }

    }

    public String modelName() {
        return model;
    }
}
