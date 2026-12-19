package pe.cibertec.prevencion;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

@SpringBootTest(properties={"app.data-mode=snapshot","app.seed=false","app.senamhi-sync=false",
"GOOGLE_CLIENT_ID=test","GOOGLE_CLIENT_SECRET=ficticio","CARIDAD_ADMINS=admin@example.org"})
class GestionTest {
    private static com.sun.net.httpserver.HttpServer stub;
    @org.springframework.test.context.DynamicPropertySource
    static void incidents(org.springframework.test.context.DynamicPropertyRegistry props) throws Exception {
        stub=com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1",0),0);
        stub.createContext("/api/v1/",x->{
            boolean admin=x.getRequestURI().getPath().startsWith("/api/v1/admin/");
            String key=x.getRequestHeaders().getFirst("X-Admin-Key");
            byte[] body=x.getRequestBody().readAllBytes();
            boolean allowed=admin?"solo-pruebas".equals(key):key==null;
            String json=Json.encode(Json.obj("route",x.getRequestURI().getPath(),"size",body.length,"method",x.getRequestMethod()));
            byte[] bytes=json.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            x.getResponseHeaders().add("Content-Type","application/json");
            x.sendResponseHeaders(allowed?200:403,bytes.length);
            try(var out=x.getResponseBody()){out.write(bytes);}
        });
        stub.start();
        props.add("INCIDENCIAS_PORT",()->stub.getAddress().getPort());
        props.add("INCIDENCIAS_KEY",()->"solo-pruebas");
    }
    @AfterAll static void stopStub(){if(stub!=null)stub.stop(0);}
    @Test void integrationBridge()throws Exception{
        var admin=google("admin@example.org",true);
        String panel="/api/gestion/incidencias/reports";
        web.perform(get(panel)).andExpect(status().isUnauthorized());
        web.perform(get(panel+"/map").with(admin)).andExpect(status().isOk()).andExpect(content().string(containsString("/api/v1/admin/reports/map")));
        web.perform(get("/api/incidencias/public/reports/PRUEBA234567")).andExpect(status().isOk());
        web.perform(post("/api/incidencias/reports").contentType("application/json").content("{}")).andExpect(status().isForbidden());
        web.perform(post("/api/incidencias/reports").with(csrf()).contentType("application/json").content("{}")).andExpect(status().isOk());
        String id=java.util.UUID.randomUUID().toString();
        web.perform(multipart("/api/incidencias/reports/"+id+"/evidence").file(new org.springframework.mock.web.MockMultipartFile("file","prueba.png","image/png",new byte[]{1,2})).with(csrf())).andExpect(status().isOk());
        web.perform(patch(panel+"/"+id+"/review").with(csrf()).with(admin).contentType("application/json").content("{}")).andExpect(status().isOk()).andExpect(content().string(containsString("PATCH")));
    }

    @TestConfiguration static class TestData{
        @Bean JdbcTemplate testJdbc(){return new JdbcTemplate(new DriverManagerDataSource(
            "jdbc:h2:mem:gestion;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","sa",""));}
    }
    @Autowired WebApplicationContext app;
    MockMvc web;
    @BeforeEach void prepare(){web=MockMvcBuilders.webAppContextSetup(app).apply(springSecurity()).build();}
    RequestPostProcessor google(String email,boolean verified){
        return oidcLogin().idToken(t->t.issuer("https://accounts.google.com").claim("email",email).claim("email_verified",verified));
    }
    @Test void deniedByDefault()throws Exception{
        web.perform(get("/api/gestion/panel")).andExpect(status().isUnauthorized());
        web.perform(get("/api/gestion/panel").with(google("admin@example.org",false))).andExpect(status().isForbidden());
        web.perform(get("/api/gestion/panel").with(google("otra@example.org",true))).andExpect(status().isForbidden());
        web.perform(post("/api/gestion/guardar").with(google("admin@example.org",true))).andExpect(status().isForbidden());
        web.perform(get("/oauth2/authorization/google")).andExpect(status().is3xxRedirection()).andExpect(header().string("Location",startsWith("https://accounts.google.com/")));
    }
    @Test void coverWorkflow() throws Exception{
        var admin=google("admin@example.org",true);
        var item=Json.obj("section","Portada","title","Mi barrio","region","Perú","detail","Contenido visible de prueba","source","","status","Publicado");
        String save="/api/gestion/guardar";
        var response=web.perform(post(save).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk()).andReturn();
        item.put("id",Json.parse(response.getResponse().getContentAsString()).get("id"));
        item.put("revision",1);item.put("title","Barrio editado");
        web.perform(post(save).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk());
        web.perform(get("/api/publicaciones")).andExpect(content().string(containsString("Barrio editado")));
        item.put("revision",2);item.put("status","Archivado");
        web.perform(post(save).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk());
        web.perform(get("/api/publicaciones")).andExpect(content().string(not(containsString("Barrio editado"))));
    }
    @Test void editorialFlow()throws Exception{
        var admin=google("admin@example.org",true);
        var editor=google("editor@example.org",true);
        String permission=Json.encode(Json.obj("email","editor@example.org","add",true));
        String path="/api/gestion/permisos";
        var item=Json.obj("section","Noticias","title","Ejemplo","region","Piura","detail","Resumen de prueba","source","https://www.gob.pe/","status","Publicado");
        String save="/api/gestion/guardar";
        web.perform(post(save).with(editor).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isForbidden());
        web.perform(post(save).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk());
        web.perform(post("/api/v1/reports").with(csrf()).contentType("application/json").content(Json.encode(item).replace("Ejemplo","Reservado"))).andExpect(status().isOk());
        web.perform(get("/api/publicaciones")).andExpect(content().string(containsString("Ejemplo"))).andExpect(content().string(not(containsString("Reservado"))));
        web.perform(get("/api/gestion/incidencias/reports").with(editor)).andExpect(status().isForbidden());
        web.perform(get("/api/gestion/panel").with(admin)).andExpect(status().isOk()).andExpect(content().string(containsString("Reservado")));
        web.perform(get("/api/gestion/incidencias/reports").with(editor)).andExpect(status().isForbidden());
        web.perform(get("/api/gestion/panel").with(editor)).andExpect(status().isForbidden());
    }
}


