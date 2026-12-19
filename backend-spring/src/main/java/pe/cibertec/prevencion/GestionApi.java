package pe.cibertec.prevencion;

import java.util.*;
import java.net.URI;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static pe.cibertec.prevencion.Json.obj;

@RestController
class GestionApi {
    private final GestionStore store;
    private final GestionSecurity access;
    GestionApi(GestionStore store,GestionSecurity access){this.store=store;this.access=access;}
    record Item(String id,String section,String title,String region,String detail,String source,String status,Integer revision){}
    record Permission(String email,boolean add){}
    private static void check(boolean ok){if(!ok)throw new ResponseStatusException(BAD_REQUEST);}
    private static String field(String x,int n){
        check(x!=null && !x.isBlank() && x.length()<=n && x.indexOf(0)<0);
        return x.trim();
    }
    @GetMapping("/api/sesion")
    Map<String,Object> session(Authentication auth,CsrfToken csrf) {
        var mail=access.email(auth);
        boolean ok=access.allowed(mail);
        return obj("local",access.local,"enabled",access.enabled,"email",ok?mail:"","admin",ok&&access.admins.contains(mail),"token",csrf.getToken());
    }
    record Block(String id,boolean show){}
    @GetMapping("/api/portada") List<String> hidden(){return access.enabled?store.hidden():List.of();}
    @PostMapping("/api/gestion/visibilidad") void toggle(Authentication auth,@RequestBody Block b){
        String actor=access.email(auth);if(!access.admins.contains(actor))throw new ResponseStatusException(FORBIDDEN);
        check(b.id()!=null&&Set.of("atajos","historias","transparencia","preparacion").contains(b.id()));store.visibility(actor,b.id(),b.show());
    }
    @GetMapping("/api/publicaciones")
    List<?> published(){return access.enabled?store.published():List.of();}
    @GetMapping("/api/gestion/panel")
    Map<String,Object> panel(Authentication auth){
        var admin=access.admins.contains(access.email(auth));
        return obj("hidden",store.hidden(),"items",store.items(),"history",admin?store.history():List.of(),
            "admins",admin?access.admins:List.of(),"editors",admin?store.editors():List.of());
    }
    @PostMapping("/api/gestion/guardar")
    Map<String,Object> change(@RequestBody Item item,Authentication auth){
        var actor=access.email(auth);
        var admin=access.admins.contains(actor);
        boolean report="Reportes".equals(item.section());
        var section=field(item.section(),30);
        check(Set.of("Portada","Comunidad","Clima","Reportes","Donaciones","Prevención","Alertas","Noticias","Contactos","Chatbot").contains(section));
        var status=field(item.status(),20); if(section.equals("Portada"))check(item.title().length()<=65&&item.detail().length()<=210);
        check((report?Set.of("Pendiente","En revisión","Aprobado","Rechazado"):Set.of("Borrador","Publicado","Archivado")).contains(status));
        if(!admin && (status.equals("Publicado")||status.equals("Aprobado")||status.equals("Rechazado")))
            throw new ResponseStatusException(FORBIDDEN);
        String url=item.source()==null?"":item.source().trim();
        if(!report && (!section.equals("Portada")||!url.isEmpty()) && (!url.isEmpty()||status.equals("Publicado"))){
            try {
                URI uri=URI.create(field(url,600));
                check("https".equals(uri.getScheme()) && uri.getHost()!=null && uri.getUserInfo()==null);
            } catch(IllegalArgumentException e){throw new ResponseStatusException(BAD_REQUEST);}
        }
        check(item.id()==null || item.id().isBlank() || item.revision()!=null);
        check(!report || (item.id()!=null && !item.id().isBlank()));
        var safe=new Item(item.id(),section,field(item.title(),120),field(item.region(),100),field(item.detail(),1200),
            report?"":url,status,item.revision());
        return obj("id",store.save(safe,actor,admin,false));
    }
    @PostMapping("/api/v1/reports")
    Map<String,Object> submit(@RequestBody Item it){
        if(!access.enabled) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        var report=new Item(null,"Reportes",field(it.title(),120),field(it.region(),100),field(it.detail(),1200),"","Pendiente",0);
        return obj("id",store.save(report,"Formulario público",false,true));
    }
}

