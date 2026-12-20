package pe.cibertec.prevencion;

import java.net.URI;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static pe.cibertec.prevencion.Json.*;

@RestController
@RequestMapping("/api/gestion/prevencion")
class PreventionAdminController {
    private static final Set<String> TYPES = Set.of("contexto", "guias", "mochila", "avisos", "mapas", "cortes");
    private final PreventionStore store;
    private final GestionSecurity security;

    private final org.springframework.jdbc.core.JdbcTemplate local;

    PreventionAdminController(PreventionStore store, GestionSecurity security, GestionStore panel) {
        this.store = store;
        this.security = security;
        local = security.local && "snapshot".equals(store.mode()) ? panel.db : null;
        if (local != null) {
            local.execute("""
                    CREATE TABLE IF NOT EXISTS cd_prevention_local (
                        tipo varchar(20), id varchar(200), revision integer NOT NULL,
                        datos clob NOT NULL, PRIMARY KEY(tipo,id))
                    """);
            local.query("SELECT tipo,datos FROM cd_prevention_local ORDER BY tipo,id", rs -> {
                store.publishLocal(rs.getString(1), parse(rs.getString(2)));
            });
        }
    }

    record Draft(String id, Integer revision, Map<String, String> fields, Map<String, String> source) {}

    @GetMapping("/{type}")
    synchronized Map<String,Object> list(Authentication auth, @PathVariable String type) {
        requireAdmin(auth, type);
        var revisions = new HashMap<String,Integer>();
        var db = local != null ? local : store.database();
        String table = local != null ? "cd_prevention_local" : "prevencion_edicion";
        db.query("SELECT id,revision FROM " + table + " WHERE tipo=?", rs -> {
            revisions.put(rs.getString(1), rs.getInt(2));
        }, type);
        return obj("rows", records(type).stream().map(item -> {
            var row = new LinkedHashMap<>(item);
            row.put("revision", revisions.getOrDefault(text(item, "id"), 0));
            row.put("readOnly", synchronizedNotice(type, item));
            return row;
        }).toList());
    }

    @PostMapping("/{type}")
    synchronized Map<String,Object> save(Authentication auth, @PathVariable String type, @RequestBody Draft draft) {
        String editor = requireAdmin(auth, type);
        var result = new AtomicReference<Map<String,Object>>();
        store.transaction(() -> {
            if (local == null) store.lockCatalog();
            boolean creating = draft.id() == null || draft.id().isBlank();
            String id = creating ? "m2-" + UUID.randomUUID() : draft.id();
            var item = new LinkedHashMap<String,Object>();
            if (!creating) {
                item.putAll(records(type).stream().filter(row -> id.equals(row.get("id"))).findFirst()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la ficha.")));
                if (synchronizedNotice(type, item)) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Edita este aviso en su fuente oficial.");
                }
            }
            var db = local != null ? local : store.database();
            String table = local != null ? "cd_prevention_local" : "prevencion_edicion";
            int revision = db.query("SELECT revision FROM " + table + " WHERE tipo=? AND id=?",
                    (rs, index) -> rs.getInt(1), type, id).stream().findFirst().orElse(0);
            if (!creating && !Objects.equals(revision, draft.revision())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "La ficha cambió. Vuelve a abrirla antes de guardar.");
            }
            item.put("id", id);
            apply(type, item, draft);
            if (local != null) {
                local.update("MERGE INTO cd_prevention_local(tipo,id,revision,datos) KEY(tipo,id) VALUES(?,?,?,?)",
                        type, id, revision + 1, encode(item));
                store.publishLocal(type, item);
                result.set(obj("id", id, "revision", revision + 1));
                return;
            }
            store.saveCatalogItem(type, item, true);
            store.database().update("""
                    INSERT INTO prevencion_edicion(tipo,id,revision,editor) VALUES(?,?,?,?)
                    ON CONFLICT(tipo,id) DO UPDATE SET revision=excluded.revision,
                        editor=excluded.editor, actualizado=now()
                    """, type, id, revision + 1, editor);
            result.set(obj("id", id, "revision", revision + 1));
        });
        return result.get();
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String,Object>> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(obj("error", error.getReason()));
    }

    private String requireAdmin(Authentication auth, String type) {
        String email = security.email(auth);
        if (!security.admins.contains(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo el administrador puede editar Prevención.");
        }
        if (!TYPES.contains(type)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Sección desconocida.");
        }
        if (local == null && !"postgres".equals(store.mode())) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Inicia Cari-Dad con PostgreSQL para editar Prevención.");
        }
        return email;
    }

    private List<Map<String,Object>> records(String type) {
        if ("avisos".equals(type)) return store.alerts();
        if ("mapas".equals(type)) return store.mapLayers();
        return rows(store.catalog().get(type)).stream()
                .filter(item -> !"cortes".equals(type) || (Boolean.FALSE.equals(item.get("test")) && !Boolean.TRUE.equals(item.get("national")))).toList();
    }

    private boolean synchronizedNotice(String type, Map<String,Object> item) {
        return "avisos".equals(type) && text(item, "id").startsWith("senamhi-")
                && !Boolean.TRUE.equals(item.get("historical"));
    }

    private void apply(String type, Map<String,Object> item, Draft draft) {
        Map<String,String> fields = draft.fields();
        item.put("title", required(fields, "title", 200));
        var source = officialSource(draft.source(), "cortes".equals(type));
        String oldUrl = text(map(item.put("source", source)), "url");
        switch (type) {
            case "contexto" -> {
                copy(fields, item, 3000, "description", "scope");
                item.put("historical", flag(fields, "historical"));
            }
            case "guias" -> {
                var steps = required(fields, "items", 7000).lines().map(String::trim)
                        .filter(line -> !line.isEmpty()).toList();
                String id = text(item, "id");
                if ("plan".equals(id) && steps.size() != 3) throw invalid("El plan requiere tres acuerdos.");
                String topic = oneOf(fields, "topic", "preparacion", "salud", "dengue");
                if (Set.of("antes", "durante", "despues", "plan").contains(id)) topic = "preparacion";
                if ("dengue".equals(id)) topic = "dengue";
                item.put("topic", topic);
                item.put("items", steps);
            }
            case "mochila" -> copy(fields, item, 1000, "category", "use", "where", "tip");
            case "avisos" -> {
                copy(fields, item, 1000, "issuer", "scope");
                item.put("scopes", scopes(fields));
                item.put("issued", date(fields, "issued").toString());
                var start = time(fields, "start");
                var end = time(fields, "end");
                if (!end.isAfter(start)) throw invalid("El fin debe ser posterior al inicio del aviso.");
                item.put("start", start.toString());
                item.put("end", end.toString());
                item.put("level", oneOf(fields, "level", "Sin nivel", "Amarillo", "Naranja", "Rojo"));
                item.put("historical", flag(fields, "historical"));
                item.put("manual", true);
            }
            case "mapas" -> {
                copy(fields, item, 1600, "scope", "documentDate", "note");
                var areas = scopes(fields);
                String mapType = oneOf(fields, "type", "inundacion", "evacuacion");
                if (!oldUrl.equals(source.get("url")) || !areas.equals(item.get("scopes")) ||
                        !mapType.equals(item.get("type"))) {
                    for (String key : List.of("image", "geojson", "legend")) item.remove(key);
                }
                item.put("scopes", areas);
                item.put("type", mapType);
                item.put("year", number(required(fields, "year", 4), 1800, 2100, "año del documento"));
                item.put("format", oneOf(fields, "format", "PDF", "Mapa web", "Ficha oficial"));
                item.put("historical", true);
                item.put("applicabilityConfirmed", false);
            }
            case "cortes" -> applyCut(fields, item);
        }
    }

    private Map<String,Object> officialSource(Map<String,String> source, boolean dengue) {
        String url = required(source, "url", 1600);
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException e) {
            throw invalid("Escribe un enlace HTTPS válido de la fuente oficial.");
        }
        String host = Optional.ofNullable(uri.getHost()).orElse("").toLowerCase(Locale.ROOT);
        boolean official = host.equals("gob.pe") || host.endsWith(".gob.pe");
        boolean health = Set.of("dge.gob.pe", "minsa.gob.pe", "datosabiertos.gob.pe").stream()
                .anyMatch(domain -> host.equals(domain) || host.endsWith("." + domain))
                || host.equals("www.gob.pe") && uri.getPath().startsWith("/institucion/minsa/");
        if (!"https".equals(uri.getScheme()) || uri.getRawUserInfo() != null || !official || dengue && !health) {
            throw invalid(dengue ? "Usa un enlace oficial del CDC Perú, MINSA o Datos Abiertos." :
                    "Usa un enlace oficial HTTPS de una institución peruana (.gob.pe).");
        }
        return obj("entity", required(source, "entity", 150), "title", required(source, "title", 250),
                "url", url, "reviewed", date(source, "reviewed").toString(), "period", required(source, "period", 250));
    }

    private void applyCut(Map<String,String> fields, Map<String,Object> item) {
        int year = number(required(fields, "year", 4), 2000, 2100, "año");
        int week = number(required(fields, "week", 2), 1, 53, "semana");
        var date = date(fields, "date");
        if (date.getYear() != year && !(week == 53 && date.getYear() == year + 1)) {
            throw invalid("La fecha debe corresponder al año del corte.");
        }
        var districts = store.territories().stream().map(row -> text(row, "ubigeo"))
                .filter(code -> code.startsWith("1301")).toList();
        var counts = new HashMap<String,Integer>();
        for (String line : required(fields, "counts", 2000).lines().filter(v -> !v.isBlank()).toList()) {
            String[] parts = line.split(",", -1);
            String code = parts[0].trim();
            if (parts.length != 2 || !districts.contains(code) || counts.containsKey(code)) {
                throw invalid("Usa una línea UBIGEO,casos por distrito de Trujillo y evita duplicados.");
            }
            String count = parts[1].trim();
            counts.put(code, count.isEmpty() ? null : number(count, 0, 1_000_000, "casos"));
        }
        if (counts.values().stream().noneMatch(Objects::nonNull)) throw invalid("Incluye al menos un conteo publicado.");
        item.putAll(obj("year", year, "week", week, "date", date.toString(), "test", false,
                "classification", required(fields, "classification", 180), "scopes", List.of("1301"),
                "rows", districts.stream().map(code -> obj("ubigeo", code, "cases", counts.get(code),
                        "reason", counts.get(code) == null ? "El informe no desglosa este distrito" : null)).toList()));
    }

    private List<String> scopes(Map<String,String> fields) {
        var districts = store.territories().stream().map(row -> text(row, "ubigeo")).toList();
        var codes = Arrays.stream(required(fields, "scopes", 1600).split("[,\\s]+")).distinct().toList();
        if (codes.stream().anyMatch(code -> !code.matches("\\d{2}(\\d{2}){0,2}") ||
                districts.stream().noneMatch(district -> district.startsWith(code)))) {
            throw invalid("Usa códigos UBIGEO válidos de 2, 4 o 6 dígitos.");
        }
        return codes;
    }

    private void copy(Map<String,String> fields, Map<String,Object> item, int limit, String... keys) {
        for (String key : keys) item.put(key, required(fields, key, limit));
    }

    private String required(Map<String,String> values, String field, int limit) {
        String value = values == null ? null : values.get(field);
        if (value == null || value.isBlank() || value.length() > limit) {
            throw invalid("Revisa el campo " + switch (field) {
                case "title" -> "título";
                case "entity" -> "entidad";
                case "url" -> "enlace";
                case "period" -> "periodo";
                case "reviewed" -> "fecha de revisión";
                default -> field;
            } + ".");
        }
        return value.strip();
    }

    private boolean flag(Map<String,String> values, String key) {
        return "true".equals(values.get(key));
    }

    private String oneOf(Map<String,String> values, String key, String... accepted) {
        String value = required(values, key, 100);
        if (!List.of(accepted).contains(value)) throw invalid("Selecciona una opción válida.");
        return value;
    }

    private LocalDate date(Map<String,String> values, String key) {
        try {
            return LocalDate.parse(required(values, key, 10));
        } catch (java.time.format.DateTimeParseException e) {
            throw invalid("Usa una fecha válida en formato AAAA-MM-DD.");
        }
    }

    private OffsetDateTime time(Map<String,String> values, String key) {
        try {
            return OffsetDateTime.parse(required(values, key, 35));
        } catch (java.time.format.DateTimeParseException e) {
            throw invalid("Incluye la fecha, hora y zona horaria del aviso.");
        }
    }

    private int number(String value, int min, int max, String label) {
        try {
            int number = Integer.parseInt(value);
            if (number >= min && number <= max) return number;
        } catch (NumberFormatException ignored) {}
        throw invalid("Revisa el valor de " + label + ".");
    }

    private ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
