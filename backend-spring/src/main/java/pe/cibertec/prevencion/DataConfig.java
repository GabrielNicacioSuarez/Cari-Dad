package pe.cibertec.prevencion;

import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@Configuration
public class DataConfig {
    @Bean
    @ConditionalOnProperty(name="app.data-mode", havingValue="postgres", matchIfMissing=true)
    DataSource dataSource(@Value("${app.db-url}") String url,
                          @Value("${app.db-username}") String username,
                          @Value("${app.db-password}") String password) {
        var ds = new DriverManagerDataSource();
        ds.setDriverClassName("org.postgresql.Driver");
        ds.setUrl(url); ds.setUsername(username); ds.setPassword(password);
        return ds;
    }
    @Bean
    @ConditionalOnProperty(name="app.data-mode", havingValue="postgres", matchIfMissing=true)
    JdbcTemplate jdbcTemplate(DataSource ds) { return new JdbcTemplate(ds); }
}
