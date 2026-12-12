package pe.cibertec.meteoro.ai.dto;

import pe.cibertec.meteoro.report.domain.IncidentCategory;
import pe.cibertec.meteoro.report.domain.IncidentPriority;

import java.math.BigDecimal;

public record IncidentAIClassification(
        IncidentCategory category,
        IncidentPriority priority,
        String summary,
        BigDecimal confidence
) {
}
