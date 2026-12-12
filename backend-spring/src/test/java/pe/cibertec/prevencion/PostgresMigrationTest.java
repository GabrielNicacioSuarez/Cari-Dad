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
}
