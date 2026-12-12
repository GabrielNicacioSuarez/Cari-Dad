package pe.cibertec.meteoro.shared;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.filter.CharacterEncodingFilter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class Utf8ResponseConfigTest {

    @Test
    void jsonResponsesDeclareUtf8Charset() throws Exception {
        CharacterEncodingFilter filter = new Utf8ResponseConfig().characterEncodingFilter();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/public/reports/X");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> res.setContentType("application/json"));

        assertEquals("UTF-8", request.getCharacterEncoding());
        assertTrue(response.getContentType().toLowerCase().contains("charset=utf-8"),
                "Content-Type obtenido: " + response.getContentType());
    }
}
