package pe.cibertec.prevencion;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.net.http.HttpRequest;
import java.time.Duration;
import java.util.*;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

/** El navegador solo habla con Cari-Dad. La clave del servicio no se entrega al cliente. */
@RestController
class IncidenciasApi {
    private final GestionSecurity access;
    private final String key, root;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
        .version(HttpClient.Version.HTTP_1_1).build();
    IncidenciasApi(GestionSecurity access,@Value("${INCIDENCIAS_PORT:8080}") int port,
                   @Value("${INCIDENCIAS_KEY:}") String key) {
        this.access=access;
        this.key=key.trim();
        root="http://127.0.0.1:"+port+"/api/v1";
    }
    boolean active(){return !access.local && access.enabled && !key.isEmpty();}
    @GetMapping("/api/incidencias/config")
    Map<String,Object> config(Authentication auth,CsrfToken csrf) {
        String email=access.email(auth);
        boolean admin=access.admins.contains(email);
        return Json.obj("live",active(),"configured",access.enabled&&!access.local,"admin",admin,"email",admin?email:"","token",csrf.getToken());
    }
    @PostMapping(value="/api/incidencias/reports",consumes="application/json")
    ResponseEntity<byte[]> create(@RequestBody byte[] data) {
        if(data.length>65536)throw new ResponseStatusException(CONTENT_TOO_LARGE);
        return send("/reports","POST",data,"application/json",false);
    }
    @GetMapping("/api/incidencias/public/reports/{code}")
    ResponseEntity<byte[]> tracking(@PathVariable String code){
        if(!code.matches("[A-HJ-NP-Z2-9]{12}"))throw new ResponseStatusException(BAD_REQUEST);
        return send("/public/reports/"+code,"GET",null,null,false);
    }
    @PostMapping("/api/incidencias/reports/{id}/evidence")
    ResponseEntity<byte[]> photo(@PathVariable UUID id,@RequestParam("file") MultipartFile file)throws IOException{
        if(file.isEmpty()||file.getSize()>5242880)throw new ResponseStatusException(BAD_REQUEST);
        boolean png="image/png".equals(file.getContentType());
        if(!png && !"image/jpeg".equals(file.getContentType()))throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
        String boundary="cd"+UUID.randomUUID();
        var body=new java.io.ByteArrayOutputStream();
        body.write(("--"+boundary+"\r\nContent-Disposition: form-data; name=\"file\"; filename=\"evidencia."+
            (png?"png":"jpg")+"\"\r\nContent-Type: "+file.getContentType()+"\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        file.getInputStream().transferTo(body);
        body.write(("\r\n--"+boundary+"--\r\n").getBytes(StandardCharsets.US_ASCII));
        return send("/reports/"+id+"/evidence","POST",body.toByteArray(),"multipart/form-data; boundary="+boundary,false);
    }
    private String admin(Authentication auth){
        String email=access.email(auth);
        if(!access.admins.contains(email))throw new ResponseStatusException(FORBIDDEN);
        return email;
    }
    @GetMapping({"/api/gestion/incidencias/reports","/api/gestion/incidencias/reports/map"})
    ResponseEntity<byte[]> list(Authentication auth, jakarta.servlet.http.HttpServletRequest req,@RequestParam Map<String,String> params){
        admin(auth);
        var query=new StringJoiner("&");
        params.forEach((k,v)->{
            if(!Set.of("status","category","page","size").contains(k)||!v.matches("[A-Z0-9_]{1,40}"))
                throw new ResponseStatusException(BAD_REQUEST);
            query.add(k+"="+v);
        });
        return send("/admin/reports"+(req.getRequestURI().endsWith("/map")?"/map":"")+"?"+query,"GET",null,null,true);
    }
    @GetMapping({"/api/gestion/incidencias/reports/{id}","/api/gestion/incidencias/reports/{id}/related"})
    ResponseEntity<byte[]> detail(Authentication auth,@PathVariable UUID id,jakarta.servlet.http.HttpServletRequest req){
        admin(auth);
        return send("/admin/reports/"+id+(req.getRequestURI().endsWith("/related")?"/related":""),"GET",null,null,true);
    }
    @GetMapping("/api/gestion/incidencias/reports/{id}/evidence/{evidence}/content")
    ResponseEntity<byte[]> content(Authentication auth,@PathVariable UUID id,@PathVariable UUID evidence){
        admin(auth);
        return send("/admin/reports/"+id+"/evidence/"+evidence+"/content","GET",null,null,true);
    }
    @PatchMapping("/api/gestion/incidencias/reports/{id}/review")
    ResponseEntity<byte[]> review(Authentication auth,@PathVariable UUID id,@RequestBody Map<String,Object> data){
        data.put("reviewer",admin(auth));
        return send("/admin/reports/"+id+"/review","PATCH",Json.encode(data).getBytes(StandardCharsets.UTF_8),"application/json",true);
    }
    private ResponseEntity<byte[]> send(String path,String method,byte[] body,String type,boolean privileged) {
        if(!active())throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        var request=HttpRequest.newBuilder(URI.create(root+path)).timeout(Duration.ofSeconds(35))
            .method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofByteArray(body));
        if(type!=null)request.header("Content-Type",type);
        if(privileged)request.header("X-Admin-Key",key);
        try{
            var response=client.send(request.build(),HttpResponse.BodyHandlers.ofByteArray());
            var result=ResponseEntity.status(response.statusCode()).cacheControl(CacheControl.noStore());
            response.headers().firstValue("Retry-After").ifPresent(val->result.header("Retry-After",val));
            String mime=response.headers().firstValue("Content-Type").orElse("application/json").split(";")[0];
            if(!Set.of("image/jpeg","image/png","application/json").contains(mime))mime="application/octet-stream";
            return result.contentType(MediaType.parseMediaType(mime)).body(response.body());
        }catch(InterruptedException ex){Thread.currentThread().interrupt();throw new ResponseStatusException(SERVICE_UNAVAILABLE);}
        catch(IOException ex){throw new ResponseStatusException(SERVICE_UNAVAILABLE);}
    }
}

