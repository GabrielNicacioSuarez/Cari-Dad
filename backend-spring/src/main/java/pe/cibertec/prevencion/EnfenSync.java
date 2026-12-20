package pe.cibertec.prevencion;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import javax.net.ssl.SSLHandshakeException;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import static pe.cibertec.prevencion.Json.*;

@Service
public class EnfenSync {
    private static final String REPOSITORY = "https://repositorio.imarpe.gob.pe";
    private static final URI FEED = URI.create(REPOSITORY + "/server/api/discover/search/objects"
            + "?scope=68b339bb-753d-4993-84ca-9858e064e83c"
            + "&query=title%3A%28Comunicado%20AND%20ENFEN%29&sort=dc.date.issued,DESC&size=12");
    private static final String SYNC_ID = "enfen";
    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    private final PreventionStore store;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
    private volatile Map<String, Object> current;

    public EnfenSync(PreventionStore store) {
        this.store = store;
    }

    public Map<String, Object> latest() {
        var value = current;
        if (value != null) return value;
        var saved = store.savedSync(SYNC_ID);
        String state = "snapshot".equals(store.mode()) && !saved.isEmpty() ? "demo" : "pending";
        return obj("rows", rows(saved.get("rows")), "state", state, "lastSuccess", saved.get("lastSuccess"));
    }

    @Scheduled(initialDelayString = "${app.sync-initial-delay-ms}", fixedDelayString = "${app.sync-interval-ms}")
    public void refresh() {
        if (store.database() == null) return;
        var previous = latest();
        try {
            var notices = findRecent(fetchPublicFeed(), LocalDate.now(LIMA));
            var previousRows = rows(previous.get("rows"));
            if (!previousRows.isEmpty() && text(notices.getFirst(), "issued").compareTo(text(previousRows.getFirst(), "issued")) < 0) {
                throw new IllegalStateException("El repositorio devolvió un comunicado anterior al guardado");
            }
            var updated = obj("rows", notices, "state", "success", "lastSuccess", Instant.now().toString());
            store.saveSync(SYNC_ID, updated);
            current = updated;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            current = obj("rows", rows(previous.get("rows")), "state", "error", "lastSuccess", previous.get("lastSuccess"));
            LoggerFactory.getLogger(EnfenSync.class).warn("No se pudo actualizar el comunicado del ENFEN: {}", ex.getMessage());
        }
    }


    private String fetchPublicFeed() throws IOException, InterruptedException {
        var request = HttpRequest.newBuilder(FEED).timeout(Duration.ofSeconds(15))
                .header("Accept", "application/hal+json, application/json").GET().build();
        try {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) throw new IOException("IMARPE HTTP " + response.statusCode());
            return response.body();
        } catch (SSLHandshakeException ex) {
            // Windows can retrieve missing intermediate certificates using its native TLS client.
            if (!System.getProperty("os.name", "").startsWith("Windows")) throw ex;
            var curl = Path.of(System.getenv().getOrDefault("SystemRoot", "C:\\Windows"), "System32", "curl.exe");
            var process = new ProcessBuilder(curl.toString(), "-q", "--fail", "--silent", "--max-time", "15",
                    "--max-filesize", "1048576", "--proto", "=https", FEED.toString())
                    .redirectError(ProcessBuilder.Redirect.DISCARD).start();
            try (var output = process.getInputStream()) {
                var bytes = output.readAllBytes();
                int status = process.waitFor();
                if (status != 0) throw new IOException("No se pudo validar o descargar la consulta del IMARPE (curl " + status + ")", ex);
                return new String(bytes, StandardCharsets.UTF_8);
            } finally {
                if (process.isAlive()) process.destroyForcibly();
            }
        }
    }

    static List<Map<String, Object>> findRecent(String json, LocalDate today) {
        var result = map(map(parse(json).get("_embedded")).get("searchResult"));
        var hits = rows(map(result.get("_embedded")).get("objects"));
        var entries = new HashMap<String, Map<String, Object>>();
        for (var hit : hits) {
            var item = map(map(hit.get("_embedded")).get("indexableObject"));
            String title = text(item, "name").strip();
            String normalized = title.toLowerCase(Locale.ROOT);
            if (!normalized.startsWith("comunicado oficial") || !normalized.contains("enfen")) continue;

            var fields = map(item.get("metadata"));
            String issued = metadata(fields, "dc.date.issued");
            String id;
            try {
                if (LocalDate.parse(issued).isAfter(today)) continue;
                id = UUID.fromString(text(item, "uuid")).toString();
            } catch (java.time.format.DateTimeParseException | IllegalArgumentException ex) {
                continue;
            }
            String license = metadata(fields, "dc.rights.uri");
            boolean reusable = license.equals("https://creativecommons.org/licenses/by/4.0/");
            entries.putIfAbsent(id, obj("id", id, "title", title, "issued", issued, "url", REPOSITORY + "/items/" + id,
                    "abstract", reusable ? metadata(fields, "dc.description.abstract").replaceAll("\\s+", " ") : "",
                    "license", reusable ? license : null));
        }
        if (entries.isEmpty()) throw new IllegalArgumentException("No se encontró un comunicado oficial con fecha completa");
        return entries.values().stream()
                .sorted(Comparator.comparing((Map<String, Object> row) -> text(row, "issued"))
                        .thenComparing(row -> text(row, "title")).reversed())
                .limit(3).toList();
    }

    private static String metadata(Map<String, Object> fields, String key) {
        var values = rows(fields.get(key));
        return values.isEmpty() ? "" : text(values.getFirst(), "value").strip();
    }
}
