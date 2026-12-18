package pe.cibertec.prevencion;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Value;
import java.net.URI;
import java.net.http.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={"app.data-mode=snapshot","app.senamhi-sync=false"})
class CaridadIntegrationTest {
    @Value("${local.server.port}") int port;
    HttpResponse<String> request(String path,String method)throws Exception{
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("http://localhost:"+port+path)).method(method,HttpRequest.BodyPublishers.noBody()).build(),HttpResponse.BodyHandlers.ofString());
    }
    @Test void deepLinksServeTheSameAngularShell()throws Exception{
        for(String path:new String[]{"/","/actualidad","/prevencion/donaciones","/prevencion/emergencias","/donaciones","/contactos","/reportes","/reportes/basico","/seguimiento","/seguimiento/PRUEBA234567","/gestion/incidencias","/asistente","/transparencia","/gestion","/prevencion/mochila","/prevencion/evacuacion","/clima","/comunidad"}){
            var response=request(path,"GET");assertEquals(200,response.statusCode(),path);assertTrue(response.body().contains("<app-root>"),path);assertTrue(response.body().contains("Cari-Dad"),path);
        }
    }
    @Test void preventionRemainsReadonlyAndMissingModulesDoNotPretendToReceiveData()throws Exception{
        assertEquals(405,request("/api/v1/prevencion/avisos","POST").statusCode());
        assertEquals(405,request("/api/mapas/example","POST").statusCode());
        assertEquals(403,request("/api/v1/reports","POST").statusCode());
        assertEquals(404,request("/api/v1/assistant","POST").statusCode());
    }
}


