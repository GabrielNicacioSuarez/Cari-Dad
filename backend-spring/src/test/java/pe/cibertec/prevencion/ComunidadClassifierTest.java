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
}
