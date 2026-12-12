package pe.cibertec.meteoro.report.domain;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class IncidentReportPrivacyTest {

    @Test
    void storesPublicMessageSeparatelyFromInternalDecisionNotes() {
        var report = new IncidentReport(
                "ABCDEFGH2345",
                "Se reporta acumulación de agua en la vía.",
                null,
                -8.08,
                -79.05,
                "Trujillo"
        );

        report.applyReview(
                ReportStatus.RESOLVED,
                IncidentCategory.FLOODING,
                IncidentPriority.MEDIUM,
                "El equipo confirmó la atención con el área operativa.",
                "La incidencia fue atendida. Gracias por informar a la comunidad.",
                "Equipo de revisión"
        );

        assertEquals("El equipo confirmó la atención con el área operativa.", report.getDecisionNotes());
        assertEquals("La incidencia fue atendida. Gracias por informar a la comunidad.", report.getPublicMessage());
    }
}
