package pe.cibertec.prevencion;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.containsString;
import static pe.cibertec.prevencion.Json.*;

@SpringBootTest(properties={"app.data-mode=snapshot","app.seed=false","app.senamhi-sync=false",
        "server.address=127.0.0.1","CARIDAD_LOCAL_PASSWORD=12345","CARIDAD_LOCAL_FILE=false"})
class LocalPreventionTest {
    @Autowired WebApplicationContext app;

    @Test void editOriginalAndRejectOutdatedCopy() throws Exception {
        var web = MockMvcBuilders.webAppContextSetup(app).apply(springSecurity()).build();
        var admin = user("admin").roles("LOCAL_ADMIN");
        String path = "/api/gestion/prevencion/mochila";
        web.perform(get(path)).andExpect(status().isUnauthorized());
        var response = web.perform(get(path).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        var item = rows(parse(response).get("rows")).getFirst();
        String body = encode(obj("id",item.get("id"),"revision",item.get("revision"),
                "source",item.get("source"),"fields",obj("title","Prueba de mochila local",
                "category",item.get("category"),"use",item.get("use"),"where",item.get("where"),"tip",item.get("tip"))));
        web.perform(post(path).with(admin).contentType("application/json").content(body))
                .andExpect(status().isForbidden());
        web.perform(post(path).with(admin).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isOk());
        web.perform(get("/api/mochila")).andExpect(content().string(containsString("Prueba de mochila local")));
        web.perform(post(path).with(admin).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isConflict());
    }
}
