package pe.cibertec.prevencion;

import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static pe.cibertec.prevencion.Json.obj;

@RestController
class EmergencyAlertsApi {
    private static final String ADMIN = "/api/gestion/alertas-emergencia";
    private static final Set<String> PHASES = Set.of("Inminente", "En curso");
    private static final Set<String> LEVELS = Set.of("Bajo", "Moderado", "Alto");
    private static final Set<String> PHENOMENA = Set.of("Huaico", "Desborde de quebrada", "Inundación", "Deslizamiento", "Otro");
    private static final String SELECT = """
            SELECT a.id, trim(a.ubigeo) AS ubigeo, d.departamento, d.provincia, d.nombre AS distrito,
                a.phenomenon, a.title, a.sector, a.detail, a.instructions, a.phase, a.risk,
                (extract(epoch FROM a.updated_at) * 1000)::bigint AS updated_ms,
                (extract(epoch FROM a.expires_at) * 1000)::bigint AS expires_ms, a.revision,
                CASE WHEN a.closed_at IS NOT NULL THEN 'Cerrada'
                     WHEN a.expires_at <= now() THEN 'Vencida' ELSE a.phase END AS status
            FROM cd_emergency_alerts a JOIN distrito d ON d.ubigeo = a.ubigeo
            """;

    private final JdbcTemplate db;
    private final GestionSecurity security;
    private final GestionStore store;

    EmergencyAlertsApi(ObjectProvider<JdbcTemplate> provider, GestionSecurity security,GestionStore store) {
        this.store=store;
        db=store.db;
        if(security.local)LocalDistricts.install(db);
        this.security = security;
    }

    record Draft(String ubigeo, String phenomenon, String title, String sector, String detail, String instructions,
                 String phase, String risk, int hours, int revision) {}
    record Revision(int revision) {}

    @GetMapping("/api/alertas-emergencia")
    ResponseEntity<Map<String, Object>> active(@RequestParam(defaultValue = "") String ubigeo) {
        if (!ubigeo.matches("(?:[0-9]{2}(?:[0-9]{2}){0,2})?")) throw invalid("Elige una zona válida.");
        if (db == null) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        var alerts = db.queryForList(SELECT + """
                WHERE a.closed_at IS NULL AND a.expires_at > now() AND a.ubigeo LIKE ?
                ORDER BY CASE a.risk WHEN 'Alto' THEN 3 WHEN 'Moderado' THEN 2 ELSE 1 END DESC,
                    (a.phase = 'En curso') DESC, a.updated_at DESC, a.id
                """, ubigeo + "%");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(obj("rows", alerts));
    }

    @GetMapping(ADMIN)
    Map<String, Object> list(Authentication auth) {
        admin(auth);
        return obj("rows", db.queryForList(SELECT + """
                ORDER BY (a.closed_at IS NULL AND a.expires_at > now()) DESC, a.updated_at DESC LIMIT 100
                """));
    }

    @PutMapping(ADMIN + "/{id}")
    Map<String, Object> save(Authentication auth, @PathVariable UUID id, @RequestBody Draft draft) {
        String editor = admin(auth);
        String district = clean(draft.ubigeo(), 6, "distrito");
        if (!district.matches("[0-9]{6}") || !Boolean.TRUE.equals(db.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM distrito WHERE ubigeo=?)", Boolean.class, district))) {
            throw invalid("Selecciona un distrito válido.");
        }
        String phenomenon = option(draft.phenomenon(), PHENOMENA, "fenómeno");
        String title = clean(draft.title(), 120, "título");
        String sector = clean(draft.sector(), 150, "sector");
        String detail = clean(draft.detail(), 700, "descripción");
        String instructions = clean(draft.instructions(), 400, "indicaciones");
        String phase = option(draft.phase(), PHASES, "situación");
        String risk = option(draft.risk(), LEVELS, "nivel de riesgo");
        if (draft.hours() < 1 || draft.hours() > 24) throw invalid("La alerta debe vencer entre 1 y 24 horas.");

        if (draft.revision() == 0) {
            int added=db.update("""
                    INSERT INTO cd_emergency_alerts(id,ubigeo,phenomenon,title,sector,detail,instructions,phase,risk,
                        updated_at,expires_at,updated_by)
                    VALUES(?,?,?,?,?,?,?,?,?,now(),?,?)
                    ON CONFLICT DO NOTHING
                    """, id, district, phenomenon, title, sector, detail, instructions, phase, risk, new java.sql.Timestamp(System.currentTimeMillis()+draft.hours()*3600000L), editor);
            if(added==0)return obj("id",id);
        } else {
            int changed = db.update("""
                    UPDATE cd_emergency_alerts SET ubigeo=?,phenomenon=?,title=?,sector=?,detail=?,instructions=?,
                        phase=?,risk=?,updated_at=now(),expires_at=?,
                        updated_by=?,revision=revision+1
                    WHERE id=? AND revision=? AND closed_at IS NULL
                    """, district, phenomenon, title, sector, detail, instructions, phase, risk, new java.sql.Timestamp(System.currentTimeMillis()+draft.hours()*3600000L), editor,
                    id, draft.revision());
            if (changed == 0) throw conflict();
        }
        store.audit(editor,"Emergencia · "+risk+" · "+title);
        return obj("id", id);
    }

    @PostMapping(ADMIN + "/{id}/cerrar")
    Map<String, Object> close(Authentication auth, @PathVariable UUID id, @RequestBody Revision draft) {
        String editor = admin(auth);
        int changed = db.update("""
                UPDATE cd_emergency_alerts SET closed_at=now(),updated_at=now(),updated_by=?,revision=revision+1
                WHERE id=? AND revision=? AND closed_at IS NULL
                """, editor, id, draft.revision());
        if (changed == 0) throw conflict();
        store.audit(editor,"Cierre de emergencia · "+id);
        return obj("id", id);
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, Object>> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .body(obj("error", error.getReason()));
    }

    private String admin(Authentication auth) {
        String email = security.email(auth);
        if (!security.admins.contains(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Se requiere una cuenta administradora.");
        }
        return email;
    }

    private static String clean(String value, int limit, String label) {
        if (value == null || value.isBlank() || value.strip().length() > limit || value.indexOf(0) >= 0) {
            throw invalid("Revisa el campo " + label + ".");
        }
        return value.strip();
    }

    private static String option(String value, Set<String> valid, String label) {
        if (value == null || !valid.contains(value)) throw invalid("Revisa el campo " + label + ".");
        return value;
    }

    private static ResponseStatusException invalid(String reason) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
    }

    private static ResponseStatusException conflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "La alerta cambió. Recarga el panel antes de guardar.");
    }
}
