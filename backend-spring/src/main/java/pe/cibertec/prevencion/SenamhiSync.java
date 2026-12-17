package pe.cibertec.prevencion;

import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.regex.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import static pe.cibertec.prevencion.Json.*;

@Service
public class SenamhiSync {
    static final String CHANNEL="https://www.senamhi.gob.pe/?p=aviso-meteorologico";
    final PreventionStore store;final boolean enabled;
    final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).followRedirects(HttpClient.Redirect.NORMAL).build();
    public SenamhiSync(PreventionStore store,@Value("${app.senamhi-sync}") boolean enabled){this.store=store;this.enabled=enabled;}
    @Scheduled(initialDelayString="${app.sync-initial-delay-ms}",fixedDelayString="${app.sync-interval-ms}")
    public synchronized void scheduled(){if(enabled&&store.database()!=null)synchronize();}
    @SuppressWarnings("unchecked") public static List<List<Object>> parseIndex(String html){var m=Pattern.compile("var AVMET_FILAS\\s*=\\s*(\\[[\\s\\S]*?\\]);").matcher(html);if(!m.find())throw new IllegalArgumentException("El canal cambió de formato; requiere revisión");List<List<Object>> list=MAPPER.readValue(m.group(1),List.class);if(list.stream().anyMatch(r->r.size()!=10 && (r.size()!=11 || !(r.get(10) instanceof String))))throw new IllegalArgumentException("Estructura oficial no reconocida");return list;}
    public static Map<String,Object> parseDetail(String html,List<Object> row){
        String id=str(row.get(1));int start=html.indexOf("id=\"tabs-"+id+"\"");if(start<0)throw new IllegalArgumentException("Identificador no coincide con la ficha solicitada");
        String tail=html.substring(start);var next=Pattern.compile("id=\"tabs-\\d+\"").matcher(tail);next.find();String part=next.find()?tail.substring(0,next.start()):tail;
        var months=Map.ofEntries(Map.entry("enero","01"),Map.entry("febrero","02"),Map.entry("marzo","03"),Map.entry("abril","04"),Map.entry("mayo","05"),Map.entry("junio","06"),Map.entry("julio","07"),Map.entry("agosto","08"),Map.entry("septiembre","09"),Map.entry("setiembre","09"),Map.entry("octubre","10"),Map.entry("noviembre","11"),Map.entry("diciembre","12"));
        var dates=new ArrayList<String>();var date=Pattern.compile("(\\d{1,2}) de (\\w+) de (\\d{4}) a las (\\d{2}:\\d{2}) horas").matcher(part);
        while(date.find()&&dates.size()<2)dates.add(date.group(3)+"-"+months.get(date.group(2))+"-"+String.format("%02d",Integer.parseInt(date.group(1)))+"T"+date.group(4)+":00-05:00");
        if(dates.size()!=2||!dates.get(0).startsWith(str(row.get(6)))||!dates.get(1).startsWith(str(row.get(7)))||!OffsetDateTime.parse(dates.get(1)).isAfter(OffsetDateTime.parse(dates.get(0))))throw new IllegalArgumentException("Vigencia incoherente o incompleta");
        var config=Pattern.compile("class=\"avmet-config\">([^<]+)</script>").matcher(part);if(!config.find())throw new IllegalArgumentException("Ámbito estructurado ausente");var geo=map(parse(config.group(1)).get("geo"));
        var keys=geo.keySet().stream().filter(k->k.contains("-")).toList();if(keys.isEmpty())throw new IllegalArgumentException("Sin ámbito provincial verificable");
        var provinces=keys.stream().map(k->text(map(geo.get(k)),"n")).distinct().toList();String title=str(row.get(3));
        return obj("id","senamhi-"+row.get(2)+"-"+row.get(4),"title",title,"number",row.get(4),"issuer","SENAMHI","start",dates.get(0),"end",dates.get(1),"issued",row.get(5),"scopes",keys.stream().map(k->k.replace("-","")).toList(),"scope","Sectores indicados por SENAMHI en "+String.join(", ",provinces)+". Ver mapa del aviso; no implica afectación de todo el distrito.","level",Map.of(2,"Amarillo",3,"Naranja",4,"Rojo").getOrDefault(num(row.get(9)),"Sin nivel"),"withdrawn",title.contains("CANCELADO")||title.contains("RETIRADO"),"historical",false,"source",obj("entity","SENAMHI","title","Aviso meteorológico "+row.get(4)+"-"+row.get(2),"url",url(row),"reviewed",LocalDate.now(ZoneId.of("America/Lima")).toString(),"period",row.get(5)));
    }
    static String url(List<Object> r){return "https://www.senamhi.gob.pe/?p=aviso-meteorologico-detalle&a="+r.get(2)+"&b="+r.get(1)+"&c=00&d=SENA";}
    String get(String url)throws Exception{var response=client.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(20)).header("User-Agent","PrevencionPeru-M2/2.0 (academic read-only pilot)").GET().build(),HttpResponse.BodyHandlers.ofString(java.nio.charset.StandardCharsets.UTF_8));if(response.statusCode()!=200)throw new IllegalStateException("SENAMHI HTTP "+response.statusCode());return response.body();}
    public void synchronize(){var previous=store.syncState();try{var candidates=parseIndex(get(CHANNEL)).stream().filter(r->!str(r.getFirst()).isBlank()).toList();if(candidates.size()>30)throw new IllegalStateException("Volumen de avisos inesperado");var alerts=new ArrayList<Map<String,Object>>();String details = candidates.isEmpty() ? "" : get(url(candidates.getFirst()));
        for (var row : candidates) {
            String marker = "id=\"tabs-" + row.get(1) + "\"";
            String html = details.contains(marker) ? details : get(url(row));
            alerts.add(parseDetail(html, row));
        }store.transaction(()->{var old=store.alerts();for(var a:alerts)store.upsertAlert(a);for(var a:old)if(!Boolean.TRUE.equals(a.get("historical"))&&!Boolean.TRUE.equals(a.get("manual"))&&alerts.stream().noneMatch(b->b.get("id").equals(a.get("id")))&&!PreventionRules.status(a,Instant.now()).equals("Vencido")){var retired=new LinkedHashMap<>(a);retired.put("withdrawn",true);store.upsertAlert(retired);}});store.saveSync(obj("state","success","lastSuccess",Instant.now().toString(),"message","Consulta oficial completa. Ámbito original conservado.","channel",CHANNEL));}
        catch(Exception e){var failed=new LinkedHashMap<>(previous);failed.putAll(obj("state","error","lastAttempt",Instant.now().toString(),"message","No se pudo actualizar: "+e.getMessage(),"channel",CHANNEL));store.saveSync(failed);if(store.database()!=null)store.database().update("INSERT INTO cuarentena_aviso(id,motivo,datos) VALUES('senamhi-feed',?,?::jsonb) ON CONFLICT(id) DO UPDATE SET motivo=excluded.motivo,datos=excluded.datos,revisado_at=now()",str(e.getMessage()),encode(obj("channel",CHANNEL,"lastAttempt",Instant.now().toString())));}}
}
