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
}
