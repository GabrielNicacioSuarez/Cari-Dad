package pe.cibertec.prevencion;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Value;
import java.net.*;import java.net.http.*;
import static org.junit.jupiter.api.Assertions.*;
import static pe.cibertec.prevencion.Json.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={"app.data-mode=snapshot","app.senamhi-sync=false"})
class PreventionApiTest {
    @Value("${local.server.port}")int port;
    HttpResponse<String> request(String path,String method)throws Exception{return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://localhost:"+port+path)).method(method,HttpRequest.BodyPublishers.noBody()).build(),HttpResponse.BodyHandlers.ofString());}
    @Test void contractsAndReadonly()throws Exception{assertEquals("Spring Boot",parse(request("/api/health","GET").body()).get("backend"));assertEquals(25,rows(parse(request("/api/territorios","GET").body()).get("departments")).size());assertEquals(400,request("/api/territorios?departamento=invalid","GET").statusCode());assertEquals(405,request("/api/avisos","POST").statusCode());assertEquals(404,request("/api/mapas/desconocido","GET").statusCode());assertEquals(0,rows(parse(request("/api/mapas?ubigeo=150101","GET").body()).get("rows")).size());assertEquals(25.0,rows(parse(request("/api/dengue?provincia=1301&ubigeo=130101","GET").body()).get("rows")).getFirst().get("percentage"));assertEquals(400,request("/api/dengue?provincia=1301&ubigeo=150101","GET").statusCode());assertEquals(200,request("/api/v1/prevencion/health","GET").statusCode());}

    @Test
    void historicEvacuationPlanMatchesElPorvenirAndItsProvince() throws Exception {
        String path = "/api/mapas?tipo=evacuacion&ubigeo=";
        for (String code : new String[]{"", "13", "1301", "130102"}) {
            var plans = rows(parse(request(path + code, "GET").body()).get("rows"));
            var sanIdelfonso = plans.stream().filter(plan -> "san-idelfonso-2015".equals(plan.get("id")))
                    .findFirst().orElseThrow();
            assertEquals("/plano-san-idelfonso-2015.webp", sanIdelfonso.get("image"));
            assertEquals(true, sanIdelfonso.get("historical"));
            assertEquals(false, sanIdelfonso.get("applicabilityConfirmed"));
        }
        var otherDistrict = rows(parse(request(path + "130101", "GET").body()).get("rows"));
        assertTrue(otherDistrict.stream().noneMatch(plan -> "san-idelfonso-2015".equals(plan.get("id"))));
    }

    @Test
    void officialDengueCutIncludesNationalTotalsAndHuanchaco() throws Exception {
        var cuts = rows(parse(request("/api/cortes", "GET").body()).get("rows"));
        var cut = cuts.stream().filter(item -> "cdc-2026-se48-peru".equals(item.get("id")))
                .findFirst().orElseThrow();
        var departments = (java.util.Map<?, ?>) cut.get("departments");
        assertEquals(25, departments.size());
        assertEquals(154875, departments.values().stream().mapToInt(value -> ((Number) value).intValue()).sum());

        var district = parse(request("/api/dengue?provincia=1301&ubigeo=130104&anio=2026&semana=48"
                + "&corte=cdc-2026-se48-peru", "GET").body());
        assertEquals(1047, ((Number) rows(district.get("rows")).getFirst().get("cases")).intValue());

        var geometry = parse(request("/api/geometria?nivel=departamentos", "GET").body());
        assertEquals(25, rows(geometry.get("features")).size());
    }
}
