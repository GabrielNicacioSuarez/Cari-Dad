package pe.cibertec.prevencion;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.*;
import static pe.cibertec.prevencion.Json.*;

public final class PreventionRules {
    private PreventionRules() {}
    public static boolean applies(Map<String,Object> record,String zone) {
        if(zone==null||zone.isBlank())return true;
        if(!(record.get("scopes") instanceof List<?> scopes))return false;
        return scopes.stream().map(Json::str).anyMatch(code->zone.startsWith(code)||code.startsWith(zone));
    }
    public static String status(Map<String,Object> a,Instant now) {
        if(Boolean.TRUE.equals(a.get("withdrawn")))return "Retirado";
        if(text(a,"start").isBlank()||text(a,"end").isBlank())return "Vigencia por confirmar";
        try { Instant start=OffsetDateTime.parse(text(a,"start")).toInstant(),end=OffsetDateTime.parse(text(a,"end")).toInstant();
            if(now.isBefore(start))return "Próximo";
            return now.isBefore(end)?"Vigente":"Vencido";
        } catch(Exception e) { return "Vigencia por confirmar"; }
    }
    public static boolean publishable(Map<String,Object> record) {
        Object source=record.get("source");
        if(source instanceof List<?> sources)return !sources.isEmpty()&&sources.stream().allMatch(s->publishable(obj("source",s)));
        var s=map(source);
        return !text(s,"entity").isBlank()&&!text(s,"title").isBlank()&&!text(s,"reviewed").isBlank()&&text(s,"url").startsWith("https://");
    }
    public static Map<String,Object> dengue(List<Map<String,Object>> rows,String district) {
        boolean complete=!rows.isEmpty()&&rows.stream().allMatch(r->r.get("cases")!=null);
        Integer total=complete?rows.stream().mapToInt(r->num(r.get("cases"))).sum():null;
        var filtered=rows.stream().filter(r->district==null||district.isBlank()||district.equals(text(r,"ubigeo"))).map(r->{
            var copy=new LinkedHashMap<>(r);
            copy.put("percentage",total!=null&&total>0&&r.get("cases")!=null?100.0*num(r.get("cases"))/total:null);
            return copy;
        }).toList();
        return obj("complete",complete,"total",total,"rows",filtered);
    }
}
