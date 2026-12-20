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

    private static final String WEATHER_INDEX = """
            {"status":true,"data":[{"id":29472,"year":2026,"number":529,"title":"PRECIPITACIONES",
            "cancelled":false,"emissionDate":"19/12/2026 16:18 horas","startDate":"21/12/2026 00:00 horas",
            "endDate":"23/12/2026 23:59 horas","level":{"code":3}}]}
            """;
    private static final String WEATHER_DETAIL = """
            {"status":true,"data":{"weatherWarning":{"id":29472,"year":2026,"number":529,
            "title":"PRECIPITACIONES","cancelled":false,"description":"Se esperan ráfagas cercanas a 45 km/h.","maps":[
              {"date":"lunes, 21 de diciembre de 2026","description":"Entre 10 y 40 mm/día en la costa norte.",
               "departments":[{"id":"13","provinces":[{"id":"01","name":"TRUJILLO"}]}]},
              {"departments":[{"id":"13","provinces":[{"id":"01","name":"TRUJILLO"}]},
                              {"id":"20","provinces":[{"id":"01","name":"PIURA"}]}]}
            ]}}}
            """;

    @Test void senamhiObservatoryKeepsUpcomingTimesAndAllProvincialScopes() {
        var notice = SenamhiSync.parseIndex(WEATHER_INDEX).getFirst();
        var alert = SenamhiSync.parseDetail(WEATHER_DETAIL, notice);
        assertEquals("senamhi-2026-529", alert.get("id"));
        assertEquals(Instant.parse("2026-12-21T05:00:00Z"),
                java.time.OffsetDateTime.parse(text(alert, "start")).toInstant());
        assertEquals("Próximo", PreventionRules.status(alert, Instant.parse("2026-12-20T18:00:00Z")));
        assertEquals(List.of("1301", "2001"), alert.get("scopes"));
        assertEquals("Naranja", alert.get("level"));
        assertEquals("Se esperan ráfagas cercanas a 45 km/h.", alert.get("forecastOverview"));
        var forecasts = rows(alert.get("forecastDays"));
        assertEquals(1, forecasts.size());
        assertEquals("2026-12-21", forecasts.getFirst().get("date"));
        assertEquals("lunes, 21 de diciembre de 2026", forecasts.getFirst().get("label"));
        assertEquals("Entre 10 y 40 mm/día en la costa norte.", forecasts.getFirst().get("description"));
        var withoutForecast = SenamhiSync.parseDetail(WEATHER_DETAIL.replace("\"description\"", "\"unavailable\""), notice);
        assertEquals("", withoutForecast.get("forecastOverview"));
        assertEquals(List.of(), withoutForecast.get("forecastDays"));
        assertEquals(SenamhiSync.CHANNEL + "/29472", text(map(alert.get("source")), "url"));
        assertThrows(IllegalArgumentException.class,
                () -> SenamhiSync.parseDetail(WEATHER_DETAIL.replace("29472", "29473"), notice));
        assertThrows(IllegalArgumentException.class,
                () -> SenamhiSync.parseDetail(WEATHER_DETAIL.replace("provinces", "orphaned"), notice));
    }

    @Test void senamhiDistinguishesAnEmptyListingFromAnUnavailableFeed() {
        assertEquals(List.of(), SenamhiSync.parseIndex("{\"status\":true,\"data\":[]}"));
        assertEquals(List.of(), SenamhiSync.parseIndex(WEATHER_INDEX.replace("\"cancelled\":false", "\"cancelled\":true")));
        assertThrows(IllegalArgumentException.class,
                () -> SenamhiSync.parseIndex("{\"status\":false,\"data\":[]}"));
        assertThrows(IllegalArgumentException.class,
                () -> SenamhiSync.parseIndex("{\"status\":true,\"data\":null}"));
        assertThrows(IllegalArgumentException.class, () -> SenamhiSync.parseIndex("<html>Error</html>"));
    }
}
