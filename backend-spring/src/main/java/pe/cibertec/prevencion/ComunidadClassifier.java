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
    private static final System.Logger LOG=System.getLogger("comunidad.ia");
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

    // Límite simple para que nadie sature el modelo local: máximo 20 consultas por minuto.
    private long windowStart;
    private int windowCount;
    private synchronized boolean allow(){
        long now=System.currentTimeMillis();
        if(now-windowStart>60_000){windowStart=now;windowCount=0;}
        return ++windowCount<=20;
    }
    /** Pregunta al modelo local. Vacío si no hay Ollama, si excede el límite o si falla. */
    Optional<String> ask(String prompt,int seconds,int maxTokens){
        if(ollamaUrl.isEmpty()||!allow()) return Optional.empty();
        try{
            var payload=Json.encode(Json.obj("model",model,"prompt",prompt+" /no_think","stream",false,"think",false,"keep_alive","30m",
                "options",Json.obj("num_predict",maxTokens,"temperature",0.2)));
            var req=HttpRequest.newBuilder(URI.create(ollamaUrl.replaceAll("/+$","")+"/api/generate"))
                .timeout(Duration.ofSeconds(seconds)).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload)).build();
            var res=http.send(req,HttpResponse.BodyHandlers.ofString());
            if(res.statusCode()==200){
                var m=RESPONSE.matcher(res.body());
                if(m.find()) return Optional.of(unescape(m.group(1)).trim());
                LOG.log(System.Logger.Level.WARNING,"Ollama respondió sin campo response");
            }else{
                LOG.log(System.Logger.Level.WARNING,"Ollama respondió HTTP {0}: {1}",res.statusCode(),res.body().length()>200?res.body().substring(0,200):res.body());
            }
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(Exception e){
            /* sin IA: se usa el texto de respaldo; el motivo queda en el registro para poder diagnosticarlo */
            LOG.log(System.Logger.Level.WARNING,"Ollama no respondió ({0}): {1}",e.getClass().getSimpleName(),e.getMessage());
        }
        return Optional.empty();
    }
    private static String unescape(String s){
        try{return Json.MAPPER.readValue("\""+s+"\"",String.class);}catch(Exception e){return s;}
    }

    Result classify(String title,String body){
        var text=title+". "+body;
        var prompt="Clasifica este reporte ciudadano en UNA sola categoría de esta lista: "+String.join(", ",CATEGORIES)
            +". Responde solo con la palabra de la categoría.\n\nReporte: "+text;
        var answer=ask(prompt,25,16).map(ComunidadClassifier::parse);
        if(answer.isPresent()&&answer.get()!=null) return new Result(answer.get(),"ia");
        return new Result(byRules(text),"reglas");
    }

    record Text(String text,String source){}
    private static String clip(String s,int n){
        var v=s==null?"":s.replaceAll("[\\r\\n]+"," ").trim();
        return v.length()>n?v.substring(0,n):v;
    }
    private static String sentences(String answer,int max){
        var t=answer.replaceAll("(?s)<think>.*?</think>","").replaceAll("[*#_`]","").trim();
        return t.length()>max?t.substring(0,max).trim():t;
    }
    /** Resumen breve de un conjunto de reportes. Devuelve null si no hay IA disponible. */
    Text summarize(String scope,List<String> lines){
        var data=String.join("\n- ",lines);
        var prompt="Eres el asistente de una página de prevención ante lluvias en Perú. Resume en máximo 3 frases cortas y en español "
            +"lo que reportan los vecinos"+(scope.isEmpty()?"":" ("+scope+")")+". Usa solo estos datos, no inventes cifras ni causas "
            +"y no des instrucciones médicas.\n- "+data;
        return ask(prompt,60,220).map(a->sentences(a,600)).filter(a->!a.isBlank()).map(a->new Text(a,"ia")).orElse(null);
    }
    /** Consejo práctico a partir del clima y de los reportes cercanos. Devuelve null si no hay IA. */
    Text advice(String facts){
        var prompt="Eres el asistente de una página de prevención en Perú. Con estos datos escribe un consejo práctico de máximo 2 frases, "
            +"en español, sencillo y sin alarmar. No inventes datos ni des diagnósticos médicos. Si hay reportes de dengue, "
            +"sugiere eliminar agua estancada. Datos: "+facts;
        return ask(prompt,60,140).map(a->sentences(a,360)).filter(a->!a.isBlank()).map(a->new Text(a,"ia")).orElse(null);
    }

    // —— Moderación asistida ——
    static final Pattern PHONE=Pattern.compile("(?<!\\d)(\\+?51[\\s-]?)?9\\d{2}[\\s.-]?\\d{3}[\\s.-]?\\d{3}(?!\\d)");
    static final Pattern EMAIL=Pattern.compile("[\\w.+-]+@[\\w-]+\\.[\\w.-]+");
    static final Pattern LINK=Pattern.compile("(https?://|www\\.)\\S+",Pattern.CASE_INSENSITIVE);
    static final Pattern ADDRESS=Pattern.compile("\\b(av\\.?|avenida|jr\\.?|jiron|calle|psje\\.?|pasaje|mz\\.?|manzana)\\s+[a-z0-9 .]{2,40}?\\s*(n[°ºo.]?\\s*|lote\\s*|lt\\.?\\s*)?\\d{2,5}\\b");
    static final List<String> ABUSE=List.of("idiota","estupido","imbecil","mierda","puta","conchatumadre","maldito","basura de gente");
    /** Señales que conviene revisar antes de mostrar un texto. No sustituye a una persona. */
    static List<String> flags(String text){
        var raw=text==null?"":text;
        var t=normalize(raw);
        var out=new ArrayList<String>();
        if(PHONE.matcher(raw).find()) out.add("telefono");
        if(EMAIL.matcher(raw).find()) out.add("correo");
        if(LINK.matcher(raw).find()) out.add("enlace");
        if(ADDRESS.matcher(t).find()) out.add("direccion");
        for(var w:ABUSE) if(t.contains(w)){out.add("ofensivo");break;}
        return out;
    }
    /** Motivos que retienen la publicación hasta que una persona la revise. */
    static boolean holds(List<String> flags){
        return flags.stream().anyMatch(f->!f.equals("enlace"));
    }
    /** Pregunta opcional a la IA por rumores o llamados a la violencia. Devuelve "ok" si no hay IA. */
    boolean risky(String text){
        var prompt="Responde solo SI o NO. ¿Este mensaje de un foro vecinal incita a la violencia, acusa a una persona concreta de un delito "
            +"o difunde un rumor peligroso?\n\nMensaje: "+clip(text,800);
        return ask(prompt,12,6).map(a->normalize(a).startsWith("si")).orElse(false);
    }
}
