package pe.cibertec.prevencion;

import java.util.*;
import java.net.URI;
import java.time.LocalDate;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DuplicateKeyException;
import static org.springframework.http.HttpStatus.*;

@RestController
class CatalogApi {
    private final GestionStore store;
    private final GestionSecurity access;
    CatalogApi(GestionStore store,GestionSecurity access){
        this.store=store;
        this.access=access;
        if(store.db!=null)store.db.execute("""
          CREATE TABLE IF NOT EXISTS cd_catalog(
            kind varchar(32), id varchar(120), payload text NOT NULL,
            visible boolean NOT NULL, revision integer NOT NULL, updated bigint,
            PRIMARY KEY(kind,id))
          """);
    }
    record Row(String kind,String id,Map<String,String> data,boolean visible,int revision){}
    private static final Map<String,String> fields=Map.ofEntries(
        Map.entry("org","name focus description url"),
        Map.entry("point","name entity address schedule priorityNeeds lat lng"),
        Map.entry("guide","title topic detail url"),
        Map.entry("bag","name quantity detail"),
        Map.entry("alert","title region level expires detail url"),
        Map.entry("news","title category entity date regions summary url image alt credit"),
        Map.entry("place","name type typeLabel department province district address phone hours notes lat lng"),
        Map.entry("chat","welcome mode"),
        Map.entry("faq","question answer"),
        Map.entry("home","title detail image alt action path secondary link tone order"),
        Map.entry("board","title detail"),
        Map.entry("weather","city unit detail")
    );
    private String admin(Authentication auth){
        String actor=access.email(auth);
        if(!access.admins.contains(actor))throw new ResponseStatusException(FORBIDDEN);
        return actor;
    }
    private List<Row> list(boolean full){
        if(!access.enabled || store.db==null)return List.of();
        return store.db.query("SELECT * FROM cd_catalog ORDER BY updated DESC,id",(r,i)->{
            boolean visible=r.getBoolean("visible");
            Map<String,String> data=new HashMap<>();
            if(full||visible)Json.parse(r.getString("payload")).forEach((k,v)->data.put(k,v.toString()));
            return new Row(r.getString("kind"),r.getString("id"),data,visible,r.getInt("revision"));
        });
    }
    @GetMapping("/api/catalogo") List<Row> published(){return list(false);}
    @GetMapping("/api/gestion/catalogo") List<Row> panel(Authentication auth){admin(auth);return list(true);}
    private static void check(boolean ok){if(!ok)throw new ResponseStatusException(BAD_REQUEST);}
    private static void validate(Row row){
        check(row.kind()!=null && fields.containsKey(row.kind()) && row.id()!=null && row.id().matches("[\\w.-]{1,120}"));
        if(Set.of("chat","home","weather").contains(row.kind()))check(row.id().equals("main"));
        var data=row.data();
        check(data!=null && data.keySet().equals(Set.of(fields.get(row.kind()).split(" "))));
        data.forEach((key,value)->{
            check(value!=null && value.length()<=1800 && value.indexOf(0)<0);
            if(Set.of("image","alt","credit","notes").contains(key) && value.isBlank())return;
            check(!value.isBlank());
            switch(key){
                case "url","image" -> {
                    if(key.equals("image") && value.matches("/[\\w./-]+") && !value.contains(".."))return;
                    var uri=URI.create(value);
                    check("https".equals(uri.getScheme()) && uri.getHost()!=null && uri.getUserInfo()==null);
                }
                case "path","link" -> check(Set.of("/alertas","/comunidad","/prevencion","/donaciones","/contactos","/actualidad","/clima","/asistente","/prevencion/avisos").contains(value));
                case "lat","lng" -> check(Math.abs(Double.parseDouble(value))<=(key.equals("lat")?90:180));
                case "expires" -> LocalDate.parse(value);
                case "level" -> check(Set.of("Informativa","Atención","Urgente").contains(value));
                case "unit" -> check(Set.of("°C","°F").contains(value));
                case "phone" -> check(value.matches("[+()0-9 .-]{3,32}") && value.replaceAll("\\D","").length()>=3);
                case "mode" -> check(Set.of("Completo","Solo preguntas frecuentes","Desactivado").contains(value));
            }
        });
    }
    @PostMapping("/api/gestion/catalogo")
    synchronized void save(Authentication auth,@RequestBody Row row){
        var actor=admin(auth);
        try{validate(row);}catch(IllegalArgumentException|java.time.DateTimeException e){throw new ResponseStatusException(BAD_REQUEST);}
        String json=Json.encode(row.data());
        long now=System.currentTimeMillis();
        try{
            if(row.revision()==0){
                store.db.update("INSERT INTO cd_catalog(kind,id,payload,visible,revision,updated) VALUES(?,?,?,?,1,?)",
                    row.kind(),row.id(),json,row.visible(),now);
            }else if(store.db.update("UPDATE cd_catalog SET payload=?,visible=?,updated=?,revision=revision+1 WHERE kind=? AND id=? AND revision=?",
                    json,row.visible(),now,row.kind(),row.id(),row.revision())!=1)throw new ResponseStatusException(CONFLICT);
        }catch(DuplicateKeyException e){throw new ResponseStatusException(CONFLICT);}
        store.audit(actor,row.kind()+" · "+(row.visible()?"Publicado":"Oculto")+" · "+row.id());
    }
}
