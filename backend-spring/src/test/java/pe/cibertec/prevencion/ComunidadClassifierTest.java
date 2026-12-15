package pe.cibertec.prevencion;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ComunidadClassifierTest {
    @Test void rulesPickTheMostSpecificCategory() {
        assertEquals("electricidad",ComunidadClassifier.byRules("Hace dos días no hay luz, el poste se cayó"));
        assertEquals("agua",ComunidadClassifier.byRules("Colapso de desagüe y buzón abierto"));
        assertEquals("dengue",ComunidadClassifier.byRules("Muchos zancudos y casos de dengue en la cuadra"));
        assertEquals("deslizamiento",ComunidadClassifier.byRules("Huaico bajó del cerro"));
        assertEquals("otros",ComunidadClassifier.byRules("Quisiera organizar una olla común"));
    }
    @Test void parsesModelAnswers() {
        assertEquals("inundacion",ComunidadClassifier.parse("Inundación"));
        assertEquals("vias",ComunidadClassifier.parse("vias."));
        assertNull(ComunidadClassifier.parse("no sé"));
    }
    @Test void withoutOllamaItFallsBackToRules() {
        var r=new ComunidadClassifier("","qwen3:4b").classify("Sin luz","Se fue la luz en toda la calle");
        assertEquals("electricidad",r.category());
        assertEquals("reglas",r.source());
    }

    @Test void flagsPrivateDataAndAbuse() {
        assertTrue(ComunidadClassifier.flags("Llámame al 987 654 321 por favor").contains("telefono"));
        assertTrue(ComunidadClassifier.flags("escribe a vecino@correo.com").contains("correo"));
        assertTrue(ComunidadClassifier.flags("Vivo en Jr. Los Pinos 1234").contains("direccion"));
        assertTrue(ComunidadClassifier.flags("son unos idiotas").contains("ofensivo"));
        assertTrue(ComunidadClassifier.flags("mira https://ejemplo.pe").contains("enlace"));
        assertTrue(ComunidadClassifier.flags("Se fue la luz en el barrio desde ayer").isEmpty());
    }
    @Test void onlyPrivacyAndAbuseHoldAPost() {
        assertTrue(ComunidadClassifier.holds(java.util.List.of("telefono")));
        assertFalse(ComunidadClassifier.holds(java.util.List.of("enlace")));
        assertFalse(ComunidadClassifier.holds(java.util.List.of()));
    }
    @Test void withoutOllamaAiHelpersStaySilent() {
        var ai=new ComunidadClassifier("","qwen3:4b");
        assertNull(ai.summarize("Trujillo",java.util.List.of("agua: buzón roto")));
        assertNull(ai.advice("ciudad Piura"));
        assertFalse(ai.risky("Se cayó un poste"));
    }
}
