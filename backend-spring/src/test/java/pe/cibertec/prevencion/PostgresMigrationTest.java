package pe.cibertec.prevencion;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import static org.junit.jupiter.api.Assertions.*;
import static pe.cibertec.prevencion.Json.*;

@EnabledIfEnvironmentVariable(named="M2_TEST_DB_URL",matches=".+")
class PostgresMigrationTest {
    @Test void p06IdempotentSeedCorrectionsAndExistingData(){var ds=new DriverManagerDataSource(System.getenv("M2_TEST_DB_URL"),"postgres","");var jdbc=new JdbcTemplate(ds);var factory=new StaticListableBeanFactory();factory.addBean("jdbc",jdbc);var s=new PreventionStore(factory.getBeanProvider(JdbcTemplate.class),"postgres",true);s.initialize();int before=jdbc.queryForObject("SELECT count(*) FROM dengue_semanal",Integer.class);s.initialize();assertEquals(before,jdbc.queryForObject("SELECT count(*) FROM dengue_semanal",Integer.class));assertEquals(1891,s.territories().size());var a=obj("id","m2-java-test","title","Original");s.upsertAlert(a);a.put("title","Corregido");s.upsertAlert(a);assertEquals(1,jdbc.queryForObject("SELECT count(*) FROM aviso WHERE id='m2-java-test'",Integer.class));assertTrue(jdbc.queryForObject("SELECT datos::text FROM aviso WHERE id='m2-java-test'",String.class).contains("Corregido"));jdbc.update("DELETE FROM aviso WHERE id='m2-java-test'");assertEquals(25.0,rows(s.dengue("prueba-2025-01",2025,1,"1301","130101").get("rows")).getFirst().get("percentage"));s.saveSync(obj("state","error","lastSuccess","2025-01-01T00:00:00Z"));assertEquals("2025-01-01T00:00:00Z",s.syncState().get("lastSuccess"));}

    @Test
    void readsMapMetadataFromItsDedicatedTable() {
        var dataSource = new DriverManagerDataSource(System.getenv("M2_TEST_DB_URL"), "postgres", "");
        var jdbc = new JdbcTemplate(dataSource);
        var factory = new StaticListableBeanFactory();
        factory.addBean("jdbc", jdbc);
        var store = new PreventionStore(factory.getBeanProvider(JdbcTemplate.class), "postgres", true);
        store.initialize();

        assertEquals(2, store.mapLayers().size());
        var id = text(store.mapLayers().getFirst(), "id");
        jdbc.update("UPDATE capa_mapa SET datos = jsonb_set(datos, '{title}', to_jsonb(?::text)) WHERE id = ?",
                "Título revisado en PostgreSQL", id);
        try {
            assertEquals("Título revisado en PostgreSQL", store.mapLayers().getFirst().get("title"));
        } finally {
            store.initialize();
        }
    }

    @Test
    void recoversOfficialNoticeAndDengueCountsInANewStore() {
        var dataSource = new DriverManagerDataSource(System.getenv("M2_TEST_DB_URL"), "postgres", "");
        var jdbc = new JdbcTemplate(dataSource);
        var factory = new StaticListableBeanFactory();
        factory.addBean("jdbc", jdbc);
        var provider = factory.getBeanProvider(JdbcTemplate.class);
        var store = new PreventionStore(provider, "postgres", true);
        store.initialize();

        String syncId = "enfen-persistence-" + java.util.UUID.randomUUID();
        var notice = obj("title", "Comunicado de prueba", "issued", "2026-12-14");
        try {
            store.saveSync(syncId, obj("rows", java.util.List.of(notice), "state", "success",
                    "lastSuccess", "2026-12-17T21:00:00Z"));
            var restarted = new PreventionStore(provider, "postgres", true);
            restarted.initialize();
            assertEquals(notice, rows(restarted.savedSync(syncId).get("rows")).getFirst());

            var national = restarted.dengueCuts().stream()
                    .filter(cut -> "cdc-2026-se48-peru".equals(cut.get("id"))).findFirst().orElseThrow();
            assertEquals(25, map(national.get("departments")).size());
            var huanchaco = rows(restarted.dengue("cdc-2026-se48-peru", 2026, 48, "1301", "130104")
                    .get("rows")).getFirst();
            assertEquals(1047, huanchaco.get("cases"));
        } finally {
            jdbc.update("DELETE FROM sincronizacion WHERE id=?", syncId);
        }
    }
}
