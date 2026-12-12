package pe.cibertec.meteoro.report.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record CreateIncidentRequest(

        @NotBlank(message = "La descripción es obligatoria")
        @Size(max = 4000, message = "La descripción no puede superar los 4000 caracteres")
        String description,

        OffsetDateTime occurredAt,

        @NotNull(message = "La ubicación es obligatoria")
        @Valid
        IncidentLocationRequest location,

        @Size(max = 500, message = "La referencia no puede superar los 500 caracteres")
        String addressReference
) {
}
