package pe.cibertec.prevencion;

import java.net.URI;
import java.net.http.*;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;

/** Clasifica una publicación de la comunidad: IA local (Ollama) si está disponible; si no, reglas por palabras clave. */
final class ComunidadClassifier {
    static final List<String> CATEGORIES=List.of("electricidad","agua","inundacion","deslizamiento","vias","dengue","otros");
    private static final Map<String,List<String>> WORDS=new LinkedHashMap<>();
    static {
        WORDS.put("dengue",List.of("dengue","zancudo","mosquito","fiebre","criadero","fumigacion","larvas"));
        WORDS.put("deslizamiento",List.of("huaico","deslizamiento","derrumbe","aluvion","cerro","talud","rocas"));
        WORDS.put("inundacion",List.of("inundacion","inundado","desborde","desbord","rio crecido","anegado","lluvia fuerte"));
        WORDS.put("vias",List.of("carretera","puente","via bloqueada","pista","trocha","transito","bloqueada","camino"));
        WORDS.put("electricidad",List.of("luz","electric","apagon","poste","cable","transformador","corte de energia","sin energia"));
        WORDS.put("agua",List.of("agua","desague","tuberia","buzon","alcantarilla","sedapal","sedalib","potable","colapso"));
    }
    private static final Pattern RESPONSE=Pattern.compile("\"response\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
    private final String ollamaUrl,model;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    ComunidadClassifier(String ollamaUrl,String model){this.ollamaUrl=ollamaUrl==null?"":ollamaUrl.trim();this.model=model;}

    static String normalize(String text){
        return Normalizer.normalize(text==null?"":text,Normalizer.Form.NFD).replaceAll("\\p{M}+","").toLowerCase(Locale.ROOT);
    }
    /** Reglas por palabras clave. Devuelve "otros" si nada coincide. */
    static String byRules(String text){
        var t=normalize(text);
        String best="otros";int top=0;
        for(var e:WORDS.entrySet()){
            int n=0;
            for(var w:e.getValue()) if(t.contains(w)) n++;
            if(n>top){top=n;best=e.getKey();}
        }
        return best;
    }
    /** Primera categoría válida mencionada en la respuesta del modelo, o null. */
    static String parse(String answer){
        var t=normalize(answer);
        String found=null;int at=Integer.MAX_VALUE;
        for(var c:CATEGORIES){int i=t.indexOf(c);if(i>=0 && i<at){at=i;found=c;}}
        return found;
    }
    record Result(String category,String source){}

    Result classify(String title,String body){
        var text=title+". "+body;
        if(!ollamaUrl.isEmpty()){
            try{
                var prompt="Clasifica este reporte ciudadano en UNA sola categoría de esta lista: "+String.join(", ",CATEGORIES)
                    +". Responde solo con la palabra de la categoría.\n\nReporte: "+text;
                var payload=Json.encode(Json.obj("model",model,"prompt",prompt,"stream",false,"think",false));
                var req=HttpRequest.newBuilder(URI.create(ollamaUrl.replaceAll("/+$","")+"/api/generate"))
                    .timeout(Duration.ofSeconds(8)).header("Content-Type","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload)).build();
                var res=http.send(req,HttpResponse.BodyHandlers.ofString());
                if(res.statusCode()==200){
                    var m=RESPONSE.matcher(res.body());
                    if(m.find()){
                        var c=parse(m.group(1));
                        if(c!=null) return new Result(c,"ia");
                    }
                }
            }catch(InterruptedException e){Thread.currentThread().interrupt();}
            catch(Exception e){/* sin IA: se usan las reglas */}
        }
        return new Result(byRules(text),"reglas");
    }
}
