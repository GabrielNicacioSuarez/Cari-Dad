package pe.cibertec.prevencion;

import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import static pe.cibertec.prevencion.Json.*;
import static pe.cibertec.prevencion.PreventionRules.*;

@RestController
@RequestMapping({"/api","/api/v1/prevencion"})
public class PreventionController {
    final PreventionStore store;final EnfenSync enfen;final String m3,m4;
    public PreventionController(PreventionStore store,EnfenSync enfen,@Value("${app.m3-url}") String m3,@Value("${app.m4-url}") String m4){this.store=store;this.enfen=enfen;this.m3=m3;this.m4=m4;}
    @GetMapping("/health") public Map<String,Object> health(){store.health();return obj("ok",true,"mode",store.mode(),"module","M2","version","2.0.0","backend","Spring Boot");}
    @GetMapping("/territorios") public Map<String,Object> territories(@RequestParam(defaultValue="") String departamento,@RequestParam(defaultValue="") String provincia){
        if((!departamento.isBlank()&&!departamento.matches("\\d{2}"))||(!provincia.isBlank()&&!provincia.matches("\\d{4}"))||(!departamento.isBlank()&&!provincia.isBlank()&&!provincia.startsWith(departamento)))throw new IllegalArgumentException("Filtro territorial inválido");
        var list=store.territories().stream().filter(z->text(z,"ubigeo").startsWith(departamento)&&text(z,"ubigeo").startsWith(provincia)).toList();
        return obj("departments",options(list,"department",2),"provinces",departamento.isBlank()?List.of():options(list,"province",4),"districts",provincia.isBlank()?List.of():options(list,"district",6),"source","INEI · catálogo 2022 · 1891 distritos","version","2022");
    }
    private List<Map<String,Object>> options(List<Map<String,Object>> zones,String key,int len){var out=new LinkedHashMap<String,Map<String,Object>>();for(var z:zones){String code=text(z,"ubigeo").substring(0,len);out.put(code,obj("code",code,"name",z.get(key)));}return new ArrayList<>(out.values());}
    @GetMapping("/avisos") public Map<String,Object> alerts(@RequestParam(defaultValue="") String ubigeo,@RequestParam(defaultValue="") String provincia,@RequestParam(defaultValue="") String departamento){
        var sync=new LinkedHashMap<>(store.syncState());Object last=sync.get("lastSuccess");if("success".equals(sync.get("state"))&&last!=null&&Instant.now().isAfter(Instant.parse(str(last)).plusSeconds(3600))){sync.put("state","stale");sync.put("message","La copia tiene más de una hora. Actualización pendiente; consulta el canal oficial.");}
        String zone=!ubigeo.isBlank()?ubigeo:!provincia.isBlank()?provincia:departamento;
        var list=store.alerts().stream().filter(PreventionRules::publishable).filter(a->applies(a,zone)).map(a->{var copy=new LinkedHashMap<>(a);copy.put("status",status(a,Instant.now()));return copy;}).toList();return obj("sync",sync,"rows",list);
    }
    @GetMapping("/enfen") public Map<String,Object> latestEnfen(){return enfen.latest();}
    @GetMapping("/mapas") public Map<String,Object> maps(@RequestParam(defaultValue="") String tipo,@RequestParam(defaultValue="") String ubigeo){return obj("rows",store.mapLayers().stream().filter(PreventionRules::publishable).filter(a->(tipo.isBlank()||tipo.equals(a.get("type")))&&applies(a,ubigeo)).toList());}
    @GetMapping("/mapas/{id}") public ResponseEntity<?> map(@PathVariable String id){return store.mapLayers().stream().filter(PreventionRules::publishable).filter(a->id.equals(a.get("id"))).findFirst().<ResponseEntity<?>>map(ResponseEntity::ok).orElseGet(()->ResponseEntity.status(404).body(obj("error","Plano no publicado")));}
    @GetMapping("/cortes")
    public Map<String,Object> cuts() {
        return obj("rows", store.dengueCuts().stream().filter(PreventionRules::publishable).toList());
    }
    @GetMapping({"/guias","/mochila","/centros","/contexto"}) public Map<String,Object> catalog(jakarta.servlet.http.HttpServletRequest request,@RequestParam(defaultValue="") String ubigeo){String type=request.getRequestURI().substring(request.getRequestURI().lastIndexOf('/')+1);var list=rows(store.catalog().get(type)).stream().filter(PreventionRules::publishable).filter(a->!type.equals("centros")||applies(a,ubigeo)).toList();return obj("rows",list);}
    @GetMapping("/dengue") public Map<String,Object> dengue(@RequestParam(defaultValue="prueba-2025-01") String corte,@RequestParam(defaultValue="2025") int anio,@RequestParam(defaultValue="1") int semana,@RequestParam(defaultValue="") String provincia,@RequestParam(defaultValue="") String ubigeo){if(!provincia.matches("\\d{4}")||semana<1||semana>53||(!ubigeo.isBlank()&&(!ubigeo.matches("\\d{6}")||!ubigeo.startsWith(provincia))))throw new IllegalArgumentException("Selecciona provincia y periodo válidos");return store.dengue(corte,anio,semana,provincia,ubigeo);}
    @GetMapping("/geometria")
    public Map<String,Object> geometry(@RequestParam(defaultValue="trujillo") String nivel) {
        String file = switch (nivel) {
            case "trujillo" -> "trujillo";
            case "departamentos", "provincias", "distritos" -> "dengue-" + nivel;
            default -> throw new IllegalArgumentException("Nivel cartográfico inválido");
        };
        return parse(resource("pilot/" + file + ".geojson"));
    }
    @GetMapping("/config") public Map<String,Object> config(){return obj("m3",m3.isBlank()?null:m3,"m4",m4.isBlank()?null:m4);}
}
