package pe.cibertec.prevencion;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import static pe.cibertec.prevencion.Json.*;

@Service
public class SenamhiSync {
    static final String CHANNEL = "https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos";
    private static final String API = "https://servicios.senamhi.gob.pe/api/risks/weather-warnings";
    private static final ZoneId LIMA = ZoneId.of("America/Lima");
    private static final DateTimeFormatter API_DATE = DateTimeFormatter
            .ofPattern("dd/MM/uuuu HH:mm 'horas'", Locale.ROOT).withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter FORECAST_DATE = DateTimeFormatter
            .ofPattern("d 'de' MMMM 'de' uuuu", Locale.forLanguageTag("es-PE")).withResolverStyle(ResolverStyle.STRICT);
    private static final Map<Integer, String> LEVELS = Map.of(2, "Amarillo", 3, "Naranja", 4, "Rojo");

    private final PreventionStore store;
    private final boolean enabled;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();

    public SenamhiSync(PreventionStore store, @Value("${app.senamhi-sync}") boolean enabled) {
        this.store = store;
        this.enabled = enabled;
    }

    @Scheduled(initialDelayString = "${app.sync-initial-delay-ms}", fixedDelayString = "${app.sync-interval-ms}")
    public void scheduled() {
        if (enabled && store.database() != null) synchronize();
    }

    record Notice(int id, int year, int number, String title, String level,
                  LocalDateTime issued, LocalDateTime starts, LocalDateTime ends) {
        String key() {
            return "senamhi-" + year + "-" + number;
        }
    }

    static List<Notice> parseIndex(String json) {
        JsonNode data = responseData(json);
        if (!data.isArray()) throw new IllegalArgumentException("Listado oficial no reconocido");
        var notices = new ArrayList<Notice>();
        var ids = new HashSet<Integer>();
        var keys = new HashSet<String>();
        for (JsonNode row : data) {
            int id = positiveInt(row, "id");
            int year = positiveInt(row, "year");
            int number = positiveInt(row, "number");
            if (!ids.add(id) || !keys.add(year + "-" + number)) {
                throw new IllegalArgumentException("Aviso duplicado en el listado oficial");
            }
            JsonNode cancelled = row.path("cancelled");
            if (!cancelled.isBoolean()) throw new IllegalArgumentException("Cancelación del aviso no reconocida");
            if (cancelled.booleanValue()) continue;
            String level = LEVELS.get(positiveInt(row.path("level"), "code"));
            if (level == null) throw new IllegalArgumentException("Nivel del aviso no reconocido");
            var starts = LocalDateTime.parse(requiredText(row, "startDate"), API_DATE);
            var ends = LocalDateTime.parse(requiredText(row, "endDate"), API_DATE);
            var issued = LocalDateTime.parse(requiredText(row, "emissionDate"), API_DATE);
            if (!ends.isAfter(starts)) throw new IllegalArgumentException("Vigencia incoherente en el aviso " + number);
            notices.add(new Notice(id, year, number, requiredText(row, "title"), level, issued, starts, ends));
        }
        return notices;
    }

    static Map<String, Object> parseDetail(String json, Notice notice) {
        JsonNode detail = responseData(json).path("weatherWarning");
        if (positiveInt(detail, "id") != notice.id() || positiveInt(detail, "year") != notice.year()
                || positiveInt(detail, "number") != notice.number() || !requiredText(detail, "title").equals(notice.title())
                || !detail.path("cancelled").isBoolean() || detail.path("cancelled").booleanValue()) {
            throw new IllegalArgumentException("La ficha oficial no coincide con el listado del aviso " + notice.number());
        }

        var provinces = new LinkedHashMap<String, String>();
        var forecastDays = new ArrayList<Map<String, Object>>();
        for (JsonNode day : array(detail, "maps")) {
            String label = optionalText(day, "date");
            String description = optionalText(day, "description");
            if (!description.isBlank() && !day.path("cancelled").asBoolean(false)) {
                forecastDays.add(obj("label", label, "date", forecastDate(label), "description", description));
            }
            for (JsonNode department : array(day, "departments")) {
                String prefix = territoryCode(department);
                for (JsonNode province : array(department, "provinces")) {
                    provinces.putIfAbsent(prefix + territoryCode(province), requiredText(province, "name"));
                }
            }
        }
        if (provinces.isEmpty()) throw new IllegalArgumentException("Sin ámbito provincial en el aviso " + notice.number());

        String issued = notice.issued().toLocalDate().toString();
        return obj("id", notice.key(), "title", notice.title(), "number", notice.number(), "issuer", "SENAMHI",
                "start", notice.starts().atZone(LIMA).toOffsetDateTime().toString(),
                "end", notice.ends().atZone(LIMA).toOffsetDateTime().toString(),
                "issued", issued, "scopes", List.copyOf(provinces.keySet()),
                "scope", "Sectores indicados por SENAMHI en " + String.join(", ", provinces.sequencedValues().stream().distinct().toList())
                        + ". Ver mapa del aviso; no implica afectación de todo el distrito.",
                "forecastOverview", optionalText(detail, "description"), "forecastDays", forecastDays,
                "level", notice.level(), "withdrawn", false, "historical", false,
                "source", obj("entity", "SENAMHI", "title", "Aviso meteorológico " + notice.number() + "-" + notice.year(),
                        "url", CHANNEL + "/" + notice.id(), "reviewed", LocalDate.now(LIMA).toString(), "period", issued));
    }

    private static JsonNode responseData(String json) {
        JsonNode root;
        try {
            root = MAPPER.readTree(json);
        } catch (tools.jackson.core.JacksonException invalidJson) {
            throw new IllegalArgumentException("El Observatorio no devolvió datos JSON válidos", invalidJson);
        }
        JsonNode status = root.path("status");
        if (!status.isBoolean() || !status.booleanValue()) {
            throw new IllegalArgumentException("El Observatorio no confirmó la consulta");
        }
        return root.path("data");
    }

    private static JsonNode array(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (!value.isArray()) throw new IllegalArgumentException("Falta el listado oficial de " + field);
        return value;
    }

    private static String requiredText(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (!value.isTextual() || value.stringValue().isBlank()) {
            throw new IllegalArgumentException("Campo oficial ausente: " + field);
        }
        return value.stringValue().strip();
    }

    private static String optionalText(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isTextual() ? value.stringValue().strip() : "";
    }

    private static String forecastDate(String label) {
        String value = label.substring(label.indexOf(',') + 1).strip().replace("setiembre", "septiembre");
        try {
            return LocalDate.parse(value, FORECAST_DATE).toString();
        } catch (DateTimeParseException invalidDate) {
            return "";
        }
    }

    private static int positiveInt(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (!value.isIntegralNumber() || !value.canConvertToInt() || value.intValue() < 1) {
            throw new IllegalArgumentException("Identificador o código oficial no reconocido: " + field);
        }
        return value.intValue();
    }

    private static String territoryCode(JsonNode node) {
        String code = requiredText(node, "id");
        if (!code.matches("[0-9]{2}")) throw new IllegalArgumentException("Código territorial de SENAMHI no reconocido");
        return code;
    }

    private String get(String url) throws Exception {
        var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(20))
                .header("Accept", "application/json")
                .header("User-Agent", "Cari-Dad/2.0 (consulta de avisos)").GET().build();
        var response = client.send(request, HttpResponse.BodyHandlers.ofString(java.nio.charset.StandardCharsets.UTF_8));
        if (response.statusCode() != 200) throw new IllegalStateException("SENAMHI HTTP " + response.statusCode());
        return response.body();
    }

    public synchronized void synchronize() {
        var previous = store.syncState();
        try {
            var notices = parseIndex(get(API));
            if (notices.size() > 30) throw new IllegalStateException("Volumen de avisos inesperado");
            var alerts = new ArrayList<Map<String, Object>>();
            for (Notice notice : notices) {
                alerts.add(parseDetail(get(API + "/" + notice.id()), notice));
            }
            Instant confirmedAt = Instant.now();
            store.transaction(() -> {
                var old = store.alerts();
                Set<String> confirmed = new HashSet<>();
                for (var alert : alerts) {
                    confirmed.add(text(alert, "id"));
                    store.upsertAlert(alert);
                }
                for (var alert : old) {
                    String id = text(alert, "id");
                    if (id.startsWith("senamhi-") && !Boolean.TRUE.equals(alert.get("historical"))
                            && !Boolean.TRUE.equals(alert.get("manual")) && !confirmed.contains(id)
                            && !"Vencido".equals(PreventionRules.status(alert, confirmedAt))) {
                        alert.put("withdrawn", true);
                        store.upsertAlert(alert);
                    }
                }
                store.saveSync(obj("state", "success", "lastSuccess", confirmedAt.toString(),
                        "message", "Consulta oficial completa. Ámbito original conservado.", "channel", CHANNEL));
            });
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
        } catch (Exception error) {
            String lastAttempt = Instant.now().toString();
            var failed = new LinkedHashMap<>(previous);
            failed.putAll(obj("state", "error", "lastAttempt", lastAttempt,
                    "message", "No se pudo actualizar: " + error.getMessage(), "channel", CHANNEL));
            store.saveSync(failed);
            store.database().update("""
                    INSERT INTO cuarentena_aviso(id,motivo,datos) VALUES('senamhi-feed',?,?::jsonb)
                    ON CONFLICT(id) DO UPDATE SET motivo=excluded.motivo,datos=excluded.datos,revisado_at=now()
                    """, str(error.getMessage()), encode(obj("channel", CHANNEL, "lastAttempt", lastAttempt)));
        }
    }
}
