package pe.cibertec.prevencion;

import java.util.*;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.support.TransactionTemplate;
import static pe.cibertec.prevencion.Json.*;

@Repository
@Order(0)
public class PreventionStore implements ApplicationRunner {
    final JdbcTemplate jdbc;
    final String mode;
    final boolean seed;
    final Map<String,Object> snapshot=parse(resource("pilot/catalogo.json"));
    final List<Map<String,Object>> territories=readTerritories();
    @SuppressWarnings("unchecked") private static List<Map<String,Object>> readTerritories(){return MAPPER.readValue(resource("pilot/territorios.json"),List.class);}
    public PreventionStore(ObjectProvider<JdbcTemplate> provider,@Value("${app.data-mode}") String mode,@Value("${app.seed}") boolean seed) {
        if(!Set.of("postgres","snapshot").contains(mode))throw new IllegalArgumentException("DATA_MODE debe ser postgres o snapshot");
        jdbc=provider.getIfAvailable();this.mode=mode;this.seed=seed;
    }
    @Override public void run(ApplicationArguments args){if(jdbc!=null&&seed)initialize();}
    public void initialize() {
        jdbc.execute(resource("db/001_initial.sql"));
        transaction(()->{
            jdbc.batchUpdate("INSERT INTO distrito VALUES(?,?,?,?) ON CONFLICT(ubigeo) DO UPDATE SET departamento=excluded.departamento,provincia=excluded.provincia,nombre=excluded.nombre",territories.stream().map(z->new Object[]{z.get("ubigeo"),z.get("department"),z.get("province"),z.get("district")}).toList());
            for(var entry:snapshot.entrySet()) for(var a:rows(entry.getValue())) {
                String type=entry.getKey(),id=text(a,"id");
                jdbc.update("INSERT INTO contenido VALUES(?,?,?::jsonb) ON CONFLICT(tipo,id) DO UPDATE SET datos=excluded.datos",type,id,encode(a));
                var sources=a.get("source") instanceof List<?> ? rows(a.get("source")) : List.of(map(a.get("source")));
                for(int i=0;i<sources.size();i++){var s=sources.get(i);if(s.isEmpty())continue;jdbc.update("INSERT INTO fuente VALUES(?,?,?,?,?::date,?) ON CONFLICT(id) DO UPDATE SET titulo=excluded.titulo,url=excluded.url,fecha_revision=excluded.fecha_revision",id+(i>0?"-"+i:""),s.get("entity"),s.get("title"),s.get("url"),s.get("reviewed"),s.get("period"));}
                if(type.equals("avisos"))upsertAlert(a);
                if(type.equals("mapas")){jdbc.update("INSERT INTO capa_mapa VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos",id,encode(a));for(Object code:(List<?>)a.get("scopes"))if(str(code).length()==6)jdbc.update("INSERT INTO capa_distrito VALUES(?,?) ON CONFLICT DO NOTHING",id,str(code));}
                if(type.equals("cortes")){var metadata=new LinkedHashMap<>(a);metadata.remove("rows");jdbc.update("INSERT INTO corte_dengue VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos",id,encode(metadata));for(var r:rows(a.get("rows")))jdbc.update("INSERT INTO dengue_semanal VALUES(?,?,?,?,?,?) ON CONFLICT(corte_id,ubigeo,anio,semana) DO UPDATE SET casos=excluded.casos,motivo=excluded.motivo",id,r.get("ubigeo"),a.get("year"),a.get("week"),r.get("cases"),r.get("reason"));}
            }
        });
    }
    public void transaction(Runnable action){if(jdbc==null){action.run();return;}new TransactionTemplate(new DataSourceTransactionManager(Objects.requireNonNull(jdbc.getDataSource()))).executeWithoutResult(s->action.run());}
    public List<Map<String,Object>> territories(){return jdbc==null?territories:jdbc.query("SELECT ubigeo,departamento,provincia,nombre FROM distrito ORDER BY ubigeo",(r,n)->obj("ubigeo",r.getString(1).strip(),"department",r.getString(2),"province",r.getString(3),"district",r.getString(4)));}
    public Map<String,Object> catalog(){if(jdbc==null)return snapshot;var result=new LinkedHashMap<String,Object>();jdbc.query("SELECT tipo,datos FROM contenido ORDER BY id",r->{String type=r.getString(1);@SuppressWarnings("unchecked") var list=(List<Map<String,Object>>)result.computeIfAbsent(type,k->new ArrayList<Map<String,Object>>());list.add(parse(r.getString(2)));});return result;}
    public List<Map<String,Object>> alerts(){return jdbc==null?rows(snapshot.get("avisos")):jdbc.query("SELECT datos FROM aviso ORDER BY id DESC",(r,n)->parse(r.getString(1)));}
    public void upsertAlert(Map<String,Object> a){if(jdbc!=null)jdbc.update("INSERT INTO aviso(id,datos) VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos,updated_at=now()",a.get("id"),encode(a));}
    public Map<String,Object> syncState(){
        if(jdbc==null)return obj("state","pending","lastSuccess",null,"message","Modo copia de demostración. No se ha realizado una consulta en vivo.");
        var list=jdbc.query("SELECT datos FROM sincronizacion WHERE id='senamhi'",(r,n)->parse(r.getString(1)));
        return list.isEmpty()?obj("state","pending","lastSuccess",null,"message","Consulta en vivo pendiente. Se muestran referencias históricas."):list.getFirst();
    }
    public void saveSync(Map<String,Object> state){if(jdbc!=null)jdbc.update("INSERT INTO sincronizacion VALUES('senamhi',?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos",encode(state));}
    public Map<String,Object> dengue(String cut,int year,int week,String province,String district){
        Map<String,Object> metadata;List<Map<String,Object>> list;
        if(jdbc==null){metadata=rows(snapshot.get("cortes")).stream().filter(c->cut.equals(c.get("id"))&&num(c.get("year"))==year&&num(c.get("week"))==week).findFirst().orElse(null);list=metadata==null?List.of():rows(metadata.get("rows")).stream().filter(r->text(r,"ubigeo").startsWith(province)).toList();}
        else{var cuts=jdbc.query("SELECT datos FROM corte_dengue WHERE id=?",(r,n)->parse(r.getString(1)),cut);metadata=cuts.isEmpty()?null:cuts.getFirst();list=jdbc.query("SELECT ubigeo,casos,motivo FROM dengue_semanal WHERE corte_id=? AND anio=? AND semana=? AND ubigeo LIKE ? ORDER BY ubigeo",(r,n)->obj("ubigeo",r.getString(1).strip(),"cases",r.getObject(2),"reason",r.getString(3)),cut,year,week,province+"%");}
        var result=PreventionRules.dengue(list,district);if(metadata!=null){metadata=new LinkedHashMap<>(metadata);metadata.remove("rows");}result.put("cut",metadata);return result;
    }
    public String mode(){return mode;}
    public JdbcTemplate database(){return jdbc;}
    public void health(){if(jdbc!=null)jdbc.queryForObject("SELECT 1",Integer.class);}
}
