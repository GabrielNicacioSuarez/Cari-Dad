package pe.cibertec.prevencion;

import java.time.Duration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DistrictBoundariesApi {
    @GetMapping(value = "/api/limites-distritales-inei-2024", produces = "application/json")
    ResponseEntity<Resource> boundaries() {
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_ENCODING, "gzip")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
                .body(new ClassPathResource("pilot/limites-distritos-gps.json.gz"));
    }
}
