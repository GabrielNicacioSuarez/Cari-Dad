package pe.cibertec.prevencion;

import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static pe.cibertec.prevencion.Json.obj;

/** Foro "Comunidad": publicaciones ciudadanas con ubicación aproximada, filtros y moderación. */
@RestController
class ComunidadApi {
    private final ComunidadStore store;
    private final GestionSecurity access;
    private final ComunidadClassifier ai;
    ComunidadApi(ComunidadStore store,GestionSecurity access,
            @Value("${OLLAMA_URL:}") String ollama,@Value("${OLLAMA_MODEL:qwen3:1.7b}") String model){
        this.store=store;this.access=access;this.ai=new ComunidadClassifier(ollama,model);
    }
    record NewPost(String category,String title,String body,String alias,String place,Double lat,Double lng){}
    record NewReply(String alias,String body){}
    record Classify(String title,String body){}
    record Status(String status){}
    record Category(String category){}

    private static void check(boolean ok){if(!ok)throw new ResponseStatusException(BAD_REQUEST);}
    private static String text(String x,int max,boolean required){
        var v=x==null?"":x.trim();
        check(!(required && v.isEmpty()) && v.length()<=max && v.indexOf(0)<0);
        return v;
    }
    private void ready(){if(!store.ready())throw new ResponseStatusException(SERVICE_UNAVAILABLE);}
    private void moderator(Authentication auth){if(!access.allowed(access.email(auth)))throw new ResponseStatusException(FORBIDDEN);}
    private static Long day(String iso,boolean end){
        if(iso==null||iso.isBlank()) return null;
        try{
            var d=LocalDate.parse(iso.trim());
            var t=end?d.plusDays(1).atStartOfDay(ZoneId.of("America/Lima")).toInstant().toEpochMilli()-1
                     :d.atStartOfDay(ZoneId.of("America/Lima")).toInstant().toEpochMilli();
            return t;
        }catch(Exception e){throw new ResponseStatusException(BAD_REQUEST);}
    }
    private static String alias(String raw){
        var a=text(raw,40,false);
        return a.isEmpty()?"Vecino":a;
    }

    record Review(List<String> flags,boolean held){}
    /** Moderación asistida: reglas siempre; IA si está disponible. Solo retiene si hay alguien que pueda revisar. */
    private Review review(String text){
        var flags=new ArrayList<>(ComunidadClassifier.flags(text));
        if(flags.isEmpty() && ai.risky(text)) flags.add("riesgo");
        boolean held=access.enabled && (ComunidadClassifier.holds(flags) || flags.contains("riesgo"));
        return new Review(flags,held);
    }

    record Brief(String category,String title,String place){}
    record Summary(String scope,List<Brief> items){}
    record Advice(String city,Double temperature,Double apparent,Double humidity,Integer rainChance,String condition,Map<String,Integer> reports){}
    /** Resumen con IA de los reportes visibles. Si no hay IA responde source "ninguna" y el cliente usa su texto de respaldo. */
    @PostMapping("/api/comunidad/resumen")
    Map<String,Object> summary(@RequestBody Summary r){
        var items=r.items()==null?List.<Brief>of():r.items();
        check(items.size()<=30);
        var lines=new ArrayList<String>();
        for(var b:items){
            check(b!=null && ComunidadClassifier.CATEGORIES.contains(b.category()));
            lines.add(b.category()+": "+text(b.title(),120,false)+(b.place()==null||b.place().isBlank()?"":" ("+text(b.place(),120,false)+")"));
        }
        if(lines.isEmpty()) return obj("text","","source","ninguna");
        var t=ai.summarize(text(r.scope(),80,false),lines);
        return t==null?obj("text","","source","ninguna"):obj("text",t.text(),"source",t.source());
    }
    @PostMapping("/api/clima/consejo")
    Map<String,Object> advice(@RequestBody Advice r){
        var facts=new StringBuilder();
        facts.append("ciudad ").append(text(r.city(),60,true));
        if(r.temperature()!=null) facts.append(", temperatura ").append(Math.round(r.temperature())).append("°C");
        if(r.apparent()!=null) facts.append(", sensación térmica ").append(Math.round(r.apparent())).append("°C");
        if(r.humidity()!=null) facts.append(", humedad ").append(Math.round(r.humidity())).append("%");
        if(r.rainChance()!=null) facts.append(", probabilidad de lluvia ").append(r.rainChance()).append("%");
        if(r.condition()!=null) facts.append(", tiempo ").append(text(r.condition(),40,false));
        var reports=r.reports()==null?Map.<String,Integer>of():r.reports();
        check(reports.size()<=10);
        var near=new ArrayList<String>();
        for(var e:reports.entrySet()){
            check(ComunidadClassifier.CATEGORIES.contains(e.getKey()) && e.getValue()!=null && e.getValue()>=0 && e.getValue()<=1000);
            near.add(e.getValue()+" de "+e.getKey());
        }
        facts.append(near.isEmpty()?"; sin reportes vecinales cercanos recientes":"; reportes vecinales cercanos de la última semana: "+String.join(", ",near));
        var t=ai.advice(facts.toString());
        return t==null?obj("text","","source","ninguna"):obj("text",t.text(),"source",t.source());
    }

    @GetMapping("/api/comunidad/estado")
    Map<String,Object> state(){return obj("enabled",store.ready(),"categories",ComunidadClassifier.CATEGORIES);}

    @GetMapping("/api/comunidad/posts")
    List<?> posts(@RequestParam(required=false) String category,@RequestParam(required=false) String from,
            @RequestParam(required=false) String to,@RequestParam(required=false) String q){
        ready();
        check(category==null||category.isBlank()||ComunidadClassifier.CATEGORIES.contains(category));
        return store.posts(false,category,day(from,false),day(to,true),q);
    }
    @PostMapping("/api/comunidad/clasificar")
    Map<String,Object> classify(@RequestBody Classify r){
        var res=ai.classify(text(r.title(),120,false),text(r.body(),1500,true));
        return obj("category",res.category(),"source",res.source());
    }
    @PostMapping("/api/comunidad/posts")
    Map<String,Object> create(@RequestBody NewPost r){
        ready();
        var title=text(r.title(),120,true);
        var body=text(r.body(),1500,true);
        check(r.lat()!=null && r.lng()!=null && r.lat()>=-19 && r.lat()<=0.5 && r.lng()>=-82 && r.lng()<=-68);
        String category=r.category()==null?"":r.category().trim();
        String source="usuario";
        if(category.isEmpty()){
            var res=ai.classify(title,body);
            category=res.category();source=res.source();
        }
        check(ComunidadClassifier.CATEGORIES.contains(category));
        // La ubicación se redondea (~1 km) para no exponer una dirección exacta.
        double lat=Math.round(r.lat()*100)/100.0,lng=Math.round(r.lng()*100)/100.0;
        var review=review(title+". "+body);
        var id=store.addPost(category,title,body,alias(r.alias()),text(r.place(),120,false),lat,lng,source,
            String.join(",",review.flags()),review.held()?"Oculto":"Publicado");
        return obj("id",id,"category",category,"source",source,"held",review.held());
    }
    @PostMapping("/api/comunidad/posts/{id}/respuestas")
    Map<String,Object> reply(@PathVariable String id,@RequestBody NewReply r){
        ready();
        var body=text(r.body(),600,true);
        var review=review(body);
        if(!store.addReply(id,alias(r.alias()),body,String.join(",",review.flags()),review.held()?"Oculto":"Publicado"))
            throw new ResponseStatusException(NOT_FOUND);
        return obj("ok",true,"held",review.held());
    }

    // —— Moderación (administradores y editores) ——
    @GetMapping("/api/gestion/comunidad/posts")
    List<?> all(Authentication auth){moderator(auth);ready();return store.posts(true,null,null,null,null);}
    @PostMapping("/api/gestion/comunidad/posts/{id}/estado")
    Map<String,Object> postStatus(@PathVariable String id,@RequestBody Status r,Authentication auth){
        moderator(auth);ready();
        check(r.status()!=null && Set.of("Publicado","Oculto").contains(r.status()));
        if(!store.setPostStatus(id,r.status())) throw new ResponseStatusException(NOT_FOUND);
        return obj("ok",true);
    }
    @PostMapping("/api/gestion/comunidad/posts/{id}/categoria")
    Map<String,Object> category(@PathVariable String id,@RequestBody Category r,Authentication auth){
        moderator(auth);ready();
        check(r.category()!=null && ComunidadClassifier.CATEGORIES.contains(r.category()));
        if(!store.setCategory(id,r.category())) throw new ResponseStatusException(NOT_FOUND);
        return obj("ok",true);
    }
    @PostMapping("/api/gestion/comunidad/respuestas/{id}/estado")
    Map<String,Object> replyStatus(@PathVariable String id,@RequestBody Status r,Authentication auth){
        moderator(auth);ready();
        check(r.status()!=null && Set.of("Publicado","Oculto").contains(r.status()));
        if(!store.setReplyStatus(id,r.status())) throw new ResponseStatusException(NOT_FOUND);
        return obj("ok",true);
    }
    @DeleteMapping("/api/gestion/comunidad/posts/{id}")
    Map<String,Object> remove(@PathVariable String id,Authentication auth){
        moderator(auth);ready();
        if(!store.deletePost(id)) throw new ResponseStatusException(NOT_FOUND);
        return obj("ok",true);
    }
}
