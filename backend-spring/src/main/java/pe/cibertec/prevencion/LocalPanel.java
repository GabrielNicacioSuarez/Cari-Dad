package pe.cibertec.prevencion;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;

// Disponible únicamente en la demostración local iniciada con clave de prueba.
final class LocalPanel {
    static boolean active(Environment env) {
        String password=env.getProperty("CARIDAD_LOCAL_PASSWORD","");
        return "snapshot".equals(env.getProperty("app.data-mode")) &&
          "127.0.0.1".equals(env.getProperty("server.address")) &&
          (password.trim().length()>=12 || "12345".equals(password));
    }
    static JdbcTemplate database(JdbcTemplate jdbc,Environment env){
        if(jdbc!=null||!active(env))return jdbc;
        String url=env.getProperty("CARIDAD_LOCAL_FILE",Boolean.class,false)?"jdbc:h2:file:./datos/panel;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE":"jdbc:h2:mem:panel;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        return new JdbcTemplate(new DriverManagerDataSource(url,"sa",""));
    }
    static void login(HttpSecurity http,String password)throws Exception{
        var encoder=PasswordEncoderFactories.createDelegatingPasswordEncoder();
        var user=User.withUsername("admin").password(encoder.encode(password)).roles("LOCAL_ADMIN").build();
        http.userDetailsService(new InMemoryUserDetailsManager(user))
            .formLogin(f->f.loginPage("/admin").loginProcessingUrl("/admin/entrar")
            .defaultSuccessUrl("/admin",true).failureUrl("/admin?denegado=1"));
    }
}

