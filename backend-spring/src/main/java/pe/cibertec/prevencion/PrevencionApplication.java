package pe.cibertec.prevencion;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PrevencionApplication {
    public static void main(String[] args) {
        boolean once=java.util.Arrays.asList(args).contains("--sync-once");
        if(once){System.setProperty("spring.main.web-application-type","none");System.setProperty("app.senamhi-sync","false");}
        var context=SpringApplication.run(PrevencionApplication.class,args);
        if(once){context.getBean(SenamhiSync.class).synchronize();System.out.println(Json.encode(context.getBean(PreventionStore.class).syncState()));context.close();}
    }
}
