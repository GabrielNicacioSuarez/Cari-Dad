package pe.cibertec.prevencion;

import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
class ContactosApi {
    private final CiudadanoStore store;

    ContactosApi(CiudadanoStore store) {
        this.store = store;
    }

    @GetMapping("/api/contactos")
    ResponseEntity<Object> list() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("source", store.ready() ? "postgres" : "pilot");
        body.put("contacts", store.listContacts());
        return ResponseEntity.ok().header("Cache-Control", "no-store").body((Object) body);
    }
}
