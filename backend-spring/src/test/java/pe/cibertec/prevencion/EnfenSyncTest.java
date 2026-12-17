package pe.cibertec.prevencion;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static pe.cibertec.prevencion.Json.*;

class EnfenSyncTest {
    @Test
    void selectsNewestDatedOfficialNoticeAndUsesTheRepositoryLink() {
        var original = item("Comunicado Oficial ENFEN N° 22-2026", "2026-12-14", true);
        var replacement = item("Comunicado Oficial ENFEN N° 01-2027", "2027-01-04", false);
        var report = item("Informe técnico ENFEN", "2027-01-05", true);
        var future = item("Comunicado Oficial ENFEN N° 02-2027", "2027-01-31", true);
        var date = LocalDate.parse("2027-01-06");

        var before = EnfenSync.findLatest(feed(future, original, report), date);
        assertEquals("Resumen oficial", before.get("abstract"));
        var after = EnfenSync.findLatest(feed(original, report, replacement, future), date);
        var entry = map(map(replacement.get("_embedded")).get("indexableObject"));
        assertEquals(entry.get("name"), after.get("title"));
        assertEquals("https://repositorio.imarpe.gob.pe/items/" + entry.get("uuid"), after.get("url"));
        assertEquals("2027-01-04", after.get("issued"));
        assertEquals("", after.get("abstract"));
    }

    @Test
    void rejectsResponseWithoutAVerifiableOfficialNotice() {
        var report = item("Informe técnico ENFEN", "2026-12-12", true);
        var incomplete = item("Comunicado Oficial ENFEN N° 22-2026", "2026", true);
        assertThrows(IllegalArgumentException.class,
                () -> EnfenSync.findLatest(feed(report, incomplete), LocalDate.parse("2026-12-17")));
    }

    private static Map<String, Object> item(String title, String date, boolean reusable) {
        var metadata = obj("dc.date.issued", List.of(obj("value", date)),
                "dc.description.abstract", List.of(obj("value", "Resumen oficial")),
                "dc.rights.uri", List.of(obj("value", reusable ? "https://creativecommons.org/licenses/by/4.0/" : "")));
        return obj("_embedded", obj("indexableObject", obj("name", title, "uuid", UUID.randomUUID().toString(),
                "metadata", metadata)));
    }

    private static String feed(Object... hits) {
        return encode(obj("_embedded", obj("searchResult", obj("_embedded", obj("objects", List.of(hits))))));
    }
}
