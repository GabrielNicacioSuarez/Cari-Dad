package pe.cibertec.meteoro.report.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TrackingCodeGeneratorTest {

    private final TrackingCodeGenerator generator = new TrackingCodeGenerator();

    @Test
    void generateShouldReturnTwelveCharactersFromSafeAlphabet() {
        String code = generator.generate();

        assertEquals(12, code.length());
        assertTrue(code.matches("[A-HJ-NP-Z2-9]{12}"));
    }

    @Test
    void generateShouldReturnDifferentCodesForIndependentReports() {
        String first = generator.generate();
        String second = generator.generate();

        assertTrue(!first.equals(second));
    }
}
