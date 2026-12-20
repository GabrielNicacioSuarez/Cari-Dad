package pe.cibertec.prevencion;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Compatibilidad con clientes antiguos. No se reciben ni consultan casos. */
@RestController
class IncidenciasApi {
    @RequestMapping({"/api/incidencias/**", "/api/gestion/incidencias/**", "/api/v1/reports"})
    ResponseEntity<Void> retired() {
        return ResponseEntity.status(410).build();
    }
}
