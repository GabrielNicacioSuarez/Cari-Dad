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
    volatile Map<String,Object> snapshot=parse(resource("pilot/catalogo.json"));
    private final Map<String, Object> demoNotices = parse(resource("pilot/avisos-demo.json"));
    final List<Map<String,Object>> territories=readTerritories();
    @SuppressWarnings("unchecked") private static List<Map<String,Object>> readTerritories(){return MAPPER.readValue(resource("pilot/territorios.json"),List.class);}
    public PreventionStore(ObjectProvider<JdbcTemplate> provider,@Value("${app.data-mode}") String mode,@Value("${app.seed}") boolean seed) {
        if(!Set.of("postgres","snapshot").contains(mode))throw new IllegalArgumentException("DATA_MODE debe ser postgres o snapshot");
        jdbc="snapshot".equals(mode)?null:provider.getIfAvailable();this.mode=mode;this.seed=seed;
    }
    @Override
    public void run(ApplicationArguments args) {
        if (jdbc == null) return;
        if (seed) initialize();
        else jdbc.execute(resource("db/001_initial.sql"));
    }
    public void initialize() {
        jdbc.execute(resource("db/001_initial.sql"));
        transaction(()->{
            jdbc.batchUpdate("INSERT INTO distrito VALUES(?,?,?,?) ON CONFLICT(ubigeo) DO UPDATE SET departamento=excluded.departamento,provincia=excluded.provincia,nombre=excluded.nombre",territories.stream().map(z->new Object[]{z.get("ubigeo"),z.get("department"),z.get("province"),z.get("district")}).toList());
            lockCatalog();
            var edited = new HashSet<>(jdbc.query("SELECT tipo,id FROM prevencion_edicion",
                    (row, index) -> List.of(row.getString(1), row.getString(2))));
            for (var entry : snapshot.entrySet()) {
                for (var item : rows(entry.getValue())) {
                    String type = entry.getKey();
                    if (!edited.contains(List.of(type, text(item, "id")))) {
                        saveCatalogItem(type, item, false);
                    }
                }
            }
        });
    }
    // El catálogo incluido en el JAR queda intacto. Cada lectura ve una versión completa.
    void publishLocal(String type, Map<String,Object> item) {
        var next = new LinkedHashMap<>(snapshot);
        var entries = new ArrayList<>(rows(next.get(type)));
        int index = 0;
        while (index < entries.size() && !Objects.equals(entries.get(index).get("id"), item.get("id"))) index++;
        if (index == entries.size()) entries.add(item);
        else entries.set(index, item);
        next.put(type, entries);
        snapshot = next;
    }

    void lockCatalog() {
        jdbc.execute("SELECT pg_advisory_xact_lock(32881461)");
    }

    void saveCatalogItem(String type, Map<String,Object> item, boolean replaceRows) {
        String id = text(item, "id");
        jdbc.update("INSERT INTO contenido VALUES(?,?,?::jsonb) ON CONFLICT(tipo,id) DO UPDATE SET datos=excluded.datos",
                type, id, encode(item));
        var sources = item.get("source") instanceof List<?> ? rows(item.get("source")) : List.of(map(item.get("source")));
        for (int i = 0; i < sources.size(); i++) {
            var source = sources.get(i);
            if (source.isEmpty()) continue;
            jdbc.update("""
                    INSERT INTO fuente VALUES(?,?,?,?,?::date,?)
                    ON CONFLICT(id) DO UPDATE SET entidad=excluded.entidad, titulo=excluded.titulo, url=excluded.url,
                        fecha_revision=excluded.fecha_revision, periodo=excluded.periodo
                    """, id + (i > 0 ? "-" + i : ""), source.get("entity"), source.get("title"),
                    source.get("url"), source.get("reviewed"), source.get("period"));
        }
        switch (type) {
            case "avisos" -> upsertAlert(item);
            case "mapas" -> {
                jdbc.update("INSERT INTO capa_mapa VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos",
                        id, encode(item));
                if (replaceRows) jdbc.update("DELETE FROM capa_distrito WHERE capa_id=?", id);
                for (Object code : (List<?>) item.get("scopes")) {
                    if (str(code).length() == 6) {
                        jdbc.update("INSERT INTO capa_distrito VALUES(?,?) ON CONFLICT DO NOTHING", id, str(code));
                    }
                }
            }
            case "cortes" -> {
                var metadata = new LinkedHashMap<>(item);
                metadata.remove("rows");
                jdbc.update("INSERT INTO corte_dengue VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos",
                        id, encode(metadata));
                if (replaceRows) jdbc.update("DELETE FROM dengue_semanal WHERE corte_id=?", id);
                for (var row : rows(item.get("rows"))) {
                    jdbc.update("""
                            INSERT INTO dengue_semanal VALUES(?,?,?,?,?,?)
                            ON CONFLICT(corte_id,ubigeo,anio,semana) DO UPDATE SET casos=excluded.casos,motivo=excluded.motivo
                            """, id,
                            row.get("ubigeo"), item.get("year"), item.get("week"), row.get("cases"), row.get("reason"));
                }
            }
        }
    }

    public void transaction(Runnable action){if(jdbc==null){action.run();return;}new TransactionTemplate(new DataSourceTransactionManager(Objects.requireNonNull(jdbc.getDataSource()))).executeWithoutResult(s->action.run());}
    List<Map<String, Object>> catalogTerritories() { return territories; }
    public List<Map<String,Object>> territories(){return jdbc==null?territories:jdbc.query("SELECT ubigeo,departamento,provincia,nombre FROM distrito ORDER BY ubigeo",(r,n)->obj("ubigeo",r.getString(1).strip(),"department",r.getString(2),"province",r.getString(3),"district",r.getString(4)));}
    public Map<String,Object> catalog(){if(jdbc==null)return snapshot;var result=new LinkedHashMap<String,Object>();jdbc.query("SELECT tipo,datos FROM contenido ORDER BY id",r->{String type=r.getString(1);@SuppressWarnings("unchecked") var list=(List<Map<String,Object>>)result.computeIfAbsent(type,k->new ArrayList<Map<String,Object>>());list.add(parse(r.getString(2)));});return result;}
    public List<Map<String,Object>> mapLayers() {
        if (jdbc == null) return rows(snapshot.get("mapas"));
        return jdbc.query("SELECT datos FROM capa_mapa ORDER BY id", (row, index) -> parse(row.getString(1)));
    }

    public List<Map<String, Object>> alerts() {
        if (jdbc != null) return jdbc.query("SELECT datos FROM aviso ORDER BY id DESC", (r, n) -> parse(r.getString(1)));
        var notices = new ArrayList<>(rows(snapshot.get("avisos")));
        notices.addAll(rows(savedSync("senamhi").get("rows")));
        return notices;
    }
    public void upsertAlert(Map<String,Object> a){if(jdbc!=null)jdbc.update("INSERT INTO aviso(id,datos) VALUES(?,?::jsonb) ON CONFLICT(id) DO UPDATE SET datos=excluded.datos,updated_at=now()",a.get("id"),encode(a));}
    public Map<String,Object> syncState(){
        if (jdbc == null) {
            var copy = savedSync("senamhi");
            return obj("state", copy.isEmpty() ? "pending" : "demo", "lastSuccess", copy.get("lastSuccess"));
        }
        var saved = savedSync("senamhi");
        return saved.isEmpty() ? obj("state","pending","lastSuccess",null,"message","Consulta en vivo pendiente. Se muestran referencias históricas.") : saved;
    }

    Map<String, Object> savedSync(String id) {
        if (jdbc == null) return "snapshot".equals(mode) ? map(demoNotices.get(id)) : Map.of();
        var records = jdbc.query("SELECT datos FROM sincronizacion WHERE id=?", (row, index) -> parse(row.getString(1)), id);
        return records.isEmpty() ? Map.of() : records.getFirst();
    }

    public void saveSync(Map<String, Object> state) { saveSync("senamhi", state); }

    void saveSync(String id, Map<String, Object> state) {
        if (jdbc != null) jdbc.update("INSERT INTO sincronizacion(id,datos) VALUES(?,?::jsonb) "
                + "ON CONFLICT(id) DO UPDATE SET datos=excluded.datos", id, encode(state));
    }
    public List<Map<String,Object>> dengueCuts() {
        if (jdbc != null) {
            return jdbc.query("SELECT datos FROM corte_dengue ORDER BY id", (row, index) -> parse(row.getString(1)));
        }
        return rows(snapshot.get("cortes")).stream().<Map<String,Object>>map(cut -> {
            var metadata = new LinkedHashMap<>(cut);
            metadata.remove("rows");
            return metadata;
        }).toList();
    }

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

