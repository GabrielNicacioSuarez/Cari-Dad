package pe.cibertec.prevencion;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static pe.cibertec.prevencion.Json.*;

class PreventionRulesTest {
    final Map<String,Object> catalog=parse(resource("pilot/catalogo.json"));
    @Test void p01DistrictUsesProvincialDenominator(){var input=cutRows("prueba-2025-01");var r=PreventionRules.dengue(input,"130101");assertEquals(20,r.get("total"));assertEquals(5,rows(r.get("rows")).getFirst().get("cases"));assertEquals(25.0,rows(r.get("rows")).getFirst().get("percentage"));assertEquals(20,PreventionRules.dengue(input,"130102").get("total"));}
    @Test void p02ZeroAndUnknownDiffer(){var zero=PreventionRules.dengue(List.of(obj("ubigeo","a","cases",0)),"");assertEquals(0,zero.get("total"));assertNull(rows(zero.get("rows")).getFirst().get("percentage"));var incomplete=PreventionRules.dengue(cutRows("prueba-incompleta"),"");assertNull(incomplete.get("total"));assertEquals(false,incomplete.get("complete"));assertTrue(rows(incomplete.get("rows")).stream().allMatch(a->a.get("percentage")==null));}
    @Test void p03HalfOpenIntervalAndWithdrawal(){var a=rows(catalog.get("avisos")).getFirst();assertEquals("Próximo",PreventionRules.status(a,Instant.parse("2025-01-07T16:59:59Z")));assertEquals("Vigente",PreventionRules.status(a,Instant.parse("2025-01-07T17:00:00Z")));assertEquals("Vencido",PreventionRules.status(a,Instant.parse("2025-01-09T04:59:00Z")));var copy=new LinkedHashMap<>(a);copy.put("withdrawn",true);assertEquals("Retirado",PreventionRules.status(copy,Instant.now()));copy.remove("withdrawn");copy.put("end",null);assertEquals("Vigencia por confirmar",PreventionRules.status(copy,Instant.now()));}
    @Test void p07OfficialPdfAndLegend(){var a=rows(catalog.get("mapas")).getFirst();assertEquals(2017,a.get("year"));assertTrue(text(map(a.get("source")),"url").endsWith("#page=69"));assertEquals(List.of("Riesgo medio","Riesgo alto"),rows(a.get("legend")).stream().map(l->text(l,"label")).toList());assertFalse(PreventionRules.applies(a,"150101"));}
    @Test void p08HistoricalEvacuationUnconfirmed(){var a=rows(catalog.get("mapas")).get(1);assertEquals(false,a.get("applicabilityConfirmed"));assertNull(a.get("geojson"));}
    @Test void p09EnfenIsNotLocalAlert(){assertEquals(true,rows(catalog.get("contexto")).getFirst().get("historical"));assertTrue(rows(catalog.get("avisos")).stream().noneMatch(a->"ENFEN".equals(a.get("issuer"))));}
    @Test void p11MissingSourceRejectedMultipleSourcesAllowed(){assertFalse(PreventionRules.publishable(obj()));var a=rows(catalog.get("guias")).getFirst();assertTrue(PreventionRules.publishable(a));assertTrue(PreventionRules.publishable(obj("source",List.of(a.get("source"),a.get("source")))));}
    @Test void p12TerritorialScope(){assertTrue(PreventionRules.applies(obj("scopes",List.of("13")),"130102"));assertFalse(PreventionRules.applies(obj("scopes",List.of("13")),"150101"));assertTrue(PreventionRules.applies(obj("scopes",List.of("1301")),"13"));}
    @Test void p14UnknownHoursNotInvented(){var a=rows(catalog.get("centros")).getFirst();assertNull(a.get("hours"));assertNull(a.get("confirmedAt"));}
    @Test void senamhiStructuredHtmlValidated(){var list=SenamhiSync.parseIndex(resource("fixtures/senamhi-index.html"));var row=list.stream().filter(r->str(r.get(1)).equals("19881")).findFirst().orElseThrow();var a=SenamhiSync.parseDetail(resource("fixtures/senamhi-detail.html"),row);assertEquals("2025-01-07T12:00:00-05:00",a.get("start"));assertTrue(((List<?>)a.get("scopes")).contains("1301"));assertThrows(IllegalArgumentException.class,()->SenamhiSync.parseIndex("<html>Error</html>"));assertEquals(List.of(),SenamhiSync.parseIndex("var AVMET_FILAS = [];"));}
    private List<Map<String,Object>> cutRows(String id) {
        return rows(rows(catalog.get("cortes")).stream().filter(cut -> id.equals(cut.get("id")))
            .findFirst().orElseThrow().get("rows"));
    }

    @Test void officialCutKeepsUnpublishedDistrictsUnknown() {
        var result = PreventionRules.dengue(cutRows("cdc-2026-se47-trujillo"), "");
        assertFalse(Boolean.TRUE.equals(result.get("complete")));
        assertNull(result.get("total"));
        var districts = rows(result.get("rows"));
        assertEquals(12, districts.size());
        assertEquals(5, districts.stream().filter(row -> row.get("cases") == null).count());
        assertEquals(667, districts.stream().filter(row -> row.get("cases") != null)
            .mapToInt(row -> num(row.get("cases"))).sum());
    }

    @Test void parsesIndexIncludingPublicationState() {
        var rows = SenamhiSync.parseIndex("""
                var AVMET_FILAS = [["e","123",2026,"Aviso de ejemplo",10,
                "2026-12-16","2026-12-18","2026-12-20",72,2,"Emitido"]];
                """);
        assertEquals("Emitido", rows.getFirst().get(10));
        assertEquals("123", rows.getFirst().get(1));
    }
}
