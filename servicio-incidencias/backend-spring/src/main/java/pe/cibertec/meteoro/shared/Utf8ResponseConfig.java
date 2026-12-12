package pe.cibertec.meteoro.shared;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.filter.CharacterEncodingFilter;

/**
 * Fuerza UTF-8 en solicitudes y respuestas para que el Content-Type incluya
 * "charset=UTF-8". Sin eso, algunos clientes (por ejemplo, Windows PowerShell 5.1)
 * leen el JSON como ISO-8859-1 y muestran "acumulÃ³" en lugar de "acumuló".
 * Reemplaza el filtro de codificación que Spring Boot registra por defecto.
 */
@Configuration
public class Utf8ResponseConfig {

    @Bean
    public CharacterEncodingFilter characterEncodingFilter() {
        return new Utf8EncodingFilter();
    }

    static class Utf8EncodingFilter extends CharacterEncodingFilter implements Ordered {

        Utf8EncodingFilter() {
            super("UTF-8", true, true);
        }

        @Override
        public int getOrder() {
            return Ordered.HIGHEST_PRECEDENCE;
        }
    }
}
