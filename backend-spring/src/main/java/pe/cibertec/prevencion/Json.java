package pe.cibertec.prevencion;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.ObjectMapper;

/** JSON flexible para conservar el contrato público de la versión 1. */
public final class Json {
    public static final ObjectMapper MAPPER = new ObjectMapper();
    private Json() {}
    public static Map<String,Object> obj(Object... pairs) {
        var out=new LinkedHashMap<String,Object>();
        for(int i=0;i<pairs.length;i+=2) out.put((String)pairs[i], pairs[i+1]);
        return out;
    }
    @SuppressWarnings("unchecked") public static Map<String,Object> map(Object value) { return value instanceof Map<?,?> ? (Map<String,Object>)value : new LinkedHashMap<>(); }
    @SuppressWarnings("unchecked") public static List<Map<String,Object>> rows(Object value) { return value instanceof List<?> ? (List<Map<String,Object>>)value : List.of(); }
    public static String str(Object value) { return value==null?"":value.toString(); }
    public static String text(Map<String,Object> o,String key) { return str(o.get(key)); }
    public static int num(Object value) { return ((Number)value).intValue(); }
    @SuppressWarnings("unchecked") public static Map<String,Object> parse(String json) { return MAPPER.readValue(json, Map.class); }
    public static String encode(Object value) { return MAPPER.writeValueAsString(value); }
    public static String resource(String name) {
        try(var in=new ClassPathResource(name).getInputStream()) { return new String(in.readAllBytes(),StandardCharsets.UTF_8); }
        catch(IOException e) { throw new IllegalStateException("Recurso no disponible: "+name,e); }
    }
}
