package pe.cibertec.prevencion;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static pe.cibertec.prevencion.Json.*;

@EnabledIfEnvironmentVariable(named = "M2_TEST_DB_URL", matches = ".+")
@SpringBootTest(properties = {
        "app.data-mode=postgres", "app.seed=true", "app.senamhi-sync=false",
        "app.db-url=${M2_TEST_DB_URL}", "app.db-username=${M2_TEST_DB_USER:postgres}",
        "app.db-password=${M2_TEST_DB_PASSWORD:}",
        "GOOGLE_CLIENT_ID=test", "GOOGLE_CLIENT_SECRET=ficticio", "CARIDAD_ADMINS=admin@example.org"
})
class PreventionAdminTest {
    @Autowired WebApplicationContext context;
    @Autowired PreventionStore store;

    @Test
    void authorizesAndPersistsNewAndExistingCards() throws Exception {
        var web = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var administrator = oidcLogin().idToken(token -> token.issuer("https://accounts.google.com")
                .claim("email", "admin@example.org").claim("email_verified", true));
        var editor = oidcLogin().idToken(token -> token.issuer("https://accounts.google.com")
                .claim("email", "editor@example.org").claim("email_verified", true));
        String path = "/api/gestion/prevencion/guias";
        var source = obj("entity", "INDECI", "title", "Preparados ante lluvias intensas",
                "url", "https://www.gob.pe/indeci", "reviewed", "2026-12-17", "period", "Campaña permanente");
        var fields = obj("title", "Preparación revisada", "topic", "preparacion", "items", "Paso editorial");
        var edit = obj("id", "antes", "revision", 0, "fields", fields, "source", source);

        web.perform(get(path)).andExpect(status().isUnauthorized());
        web.perform(get(path).with(administrator)).andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[*].id", hasItem("antes")));
        web.perform(post("/api/gestion/permisos").with(administrator).with(csrf())
                .contentType("application/json").content(encode(obj("email", "editor@example.org", "add", true))))
                .andExpect(status().isOk());
        web.perform(get(path).with(editor)).andExpect(status().isForbidden());
        web.perform(post(path).with(editor).with(csrf()).contentType("application/json").content(encode(edit)))
                .andExpect(status().isForbidden());
        web.perform(post(path).with(administrator).contentType("application/json").content(encode(edit)))
                .andExpect(status().isForbidden());
        web.perform(post(path).with(administrator).with(csrf()).contentType("application/json")
                .content(encode(edit).replace("https://www.gob.pe/indeci", "https://example.org/indeci")))
                .andExpect(status().isBadRequest());
        web.perform(post(path).with(administrator).with(csrf()).contentType("application/json").content(encode(edit)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.revision").value(1));
        web.perform(post(path).with(administrator).with(csrf()).contentType("application/json").content(encode(edit)))
                .andExpect(status().isConflict());

        fields.put("topic", "salud");
        fields.put("title", "Nueva ficha de salud");
        web.perform(post(path).with(administrator).with(csrf()).contentType("application/json")
                .content(encode(obj("fields", fields, "source", source))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id", startsWith("m2-")));
        store.initialize();
        org.junit.jupiter.api.Assertions.assertEquals("https://www.gob.pe/indeci",
                store.database().queryForObject("SELECT url FROM fuente WHERE id='antes'", String.class));
        org.junit.jupiter.api.Assertions.assertEquals(1,
                store.database().queryForObject("SELECT revision FROM prevencion_edicion WHERE tipo='guias' AND id='antes'", Integer.class));
        web.perform(get("/api/guias")).andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[?(@.id == 'antes')].title", hasItem("Preparación revisada")))
                .andExpect(jsonPath("$.rows[?(@.topic == 'salud')].title", hasItem("Nueva ficha de salud")));

        var cdc = obj("entity", "CDC Perú", "title", "Sala de dengue",
                "url", "https://www.dge.gob.pe/portal/", "reviewed", "2026-12-17", "period", "Semana de prueba");
        var cut = obj("title", "Corte de prueba interna", "year", "2026", "week", "48", "date", "2026-12-05",
                "classification", "Confirmados y probables", "counts", "130101, 0\n130102, 33");
        var created = web.perform(post("/api/gestion/prevencion/cortes").with(administrator).with(csrf())
                .contentType("application/json").content(encode(obj("fields", cut, "source", cdc))))
                .andExpect(status().isOk()).andReturn();
        String id = text(parse(created.getResponse().getContentAsString()), "id");
        web.perform(get("/api/dengue").param("corte", id).param("anio", "2026").param("semana", "48")
                .param("provincia", "1301")).andExpect(status().isOk())
                .andExpect(jsonPath("$.rows", hasSize(12)))
                .andExpect(jsonPath("$.rows[?(@.ubigeo == '130101')].cases", hasItem(0)))
                .andExpect(jsonPath("$.rows[?(@.ubigeo == '130103')].cases", hasItem(nullValue())));
    }


    @Test
    void emergencyAlertsAreDistrictSpecificAndCloseOrExpire() throws Exception {
        var web = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var administrator = oidcLogin().idToken(token -> token.issuer("https://accounts.google.com")
                .claim("email", "admin@example.org").claim("email_verified", true));
        String api = "/api/alertas-emergencia";
        var id = java.util.UUID.randomUUID();
        String edit = "/api/gestion/alertas-emergencia/" + id;
        var draft = obj("ubigeo", "130102", "phenomenon", "Huaico", "title", "Prueba de alerta operativa",
                "sector", "Sector de prueba", "detail", "Evento ficticio aislado", "instructions", "Indicaciones de prueba",
                "phase", "Inminente", "risk", "Alto", "hours", 1, "revision", 0);
        try {
            web.perform(put(edit).with(csrf()).contentType("application/json").content(encode(draft)))
                    .andExpect(status().isUnauthorized());
            web.perform(put(edit).with(administrator).with(csrf()).contentType("application/json").content(encode(draft)))
                    .andExpect(status().isOk());
            web.perform(put(edit).with(administrator).with(csrf()).contentType("application/json").content(encode(draft)))
                    .andExpect(status().isOk());
            web.perform(get(api).param("ubigeo", "130102")).andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.rows[*].id", hasItem(id.toString())))
                    .andExpect(jsonPath("$.rows[?(@.id == '" + id + "')].revision", hasItem(1)));
            web.perform(get(api).param("ubigeo", "130104")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.rows[*].id", not(hasItem(id.toString()))));

            store.database().update("""
                    UPDATE cd_emergency_alerts SET updated_at=now()-interval '2 hours', expires_at=now()-interval '1 hour'
                    WHERE id=?
                    """, id);
            web.perform(get(api).param("ubigeo", "130102")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.rows[*].id", not(hasItem(id.toString()))));

            draft.put("revision", 1);
            draft.put("phase", "En curso");
            web.perform(put(edit).with(administrator).with(csrf()).contentType("application/json").content(encode(draft)))
                    .andExpect(status().isOk());
            web.perform(get(api).param("ubigeo", "130102")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.rows[?(@.id == '" + id + "')].phase", hasItem("En curso")));
            web.perform(post(edit + "/cerrar").with(administrator).with(csrf()).contentType("application/json")
                    .content(encode(obj("revision", 2)))).andExpect(status().isOk());
            web.perform(get(api).param("ubigeo", "130102")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.rows[*].id", not(hasItem(id.toString()))));
        } finally {
            store.database().update("DELETE FROM cd_emergency_alerts WHERE id=?", id);
        }
    }
}
