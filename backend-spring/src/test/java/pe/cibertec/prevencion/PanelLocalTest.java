package pe.cibertec.prevencion;

import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

@SpringBootTest(properties={"app.data-mode=snapshot","app.seed=false","app.senamhi-sync=false",
    "server.address=127.0.0.1","CARIDAD_LOCAL_PASSWORD=12345","CARIDAD_LOCAL_FILE=false"})
class PanelLocalTest {
    @Autowired WebApplicationContext context;
    MockMvc web;
    @BeforeEach void prepare(){web=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();}

    @Test void publicCatalogOmitsHiddenTextAndRejectsOutdatedEdits()throws Exception{
        var admin=user("admin").roles("LOCAL_ADMIN");
        String endpoint="/api/gestion/catalogo";
        var item=Json.obj("kind","board","id","pilot","visible",true,"revision",0,
            "data",Json.obj("title","Prueba local","detail","Mensaje piloto"));
        web.perform(get(endpoint)).andExpect(status().isUnauthorized());
        web.perform(post(endpoint).with(admin).contentType("application/json").content(Json.encode(item))).andExpect(status().isForbidden());
        web.perform(post(endpoint).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk());
        web.perform(get("/api/catalogo")).andExpect(content().string(containsString("Mensaje piloto")));
        item.put("revision",1);
        item.put("visible",false);
        web.perform(post(endpoint).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isOk());
        web.perform(post(endpoint).with(admin).with(csrf()).contentType("application/json").content(Json.encode(item))).andExpect(status().isConflict());
        web.perform(get("/api/catalogo")).andExpect(content().string(not(containsString("Mensaje piloto"))));
    }
    @Test void districtFilterAndClosure()throws Exception{
        var admin=user("admin").roles("LOCAL_ADMIN");
        String endpoint="/api/gestion/alertas-emergencia/"+UUID.randomUUID();
        String draft=Json.encode(Json.obj("ubigeo","130102","phenomenon","Huaico","title","Simulacro",
          "sector","Sector piloto","detail","Prueba","instructions","Simulación","phase","En curso","risk","Alto","hours",2,"revision",0));
        web.perform(put(endpoint).with(admin).with(csrf()).contentType("application/json").content(draft)).andExpect(status().isOk());
        web.perform(get("/api/alertas-emergencia?ubigeo=130102")).andExpect(jsonPath("$.rows[0].title").value("Simulacro"));
        web.perform(get("/api/alertas-emergencia?ubigeo=20")).andExpect(jsonPath("$.rows").isEmpty());
        web.perform(post(endpoint+"/cerrar").with(admin).with(csrf()).contentType("application/json").content(Json.encode(Json.obj("revision",1)))).andExpect(status().isOk());
        web.perform(get("/api/alertas-emergencia")).andExpect(jsonPath("$.rows").isEmpty());
    }
}
