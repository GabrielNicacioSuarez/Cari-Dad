package pe.cibertec.prevencion;

import java.util.*;
import java.time.Instant;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
class GestionStore {
    final JdbcTemplate db;
    GestionStore(ObjectProvider<JdbcTemplate> provider, org.springframework.core.env.Environment env) {
        db=LocalPanel.database(provider.getIfAvailable(),env);
        if(db==null) return;
        db.execute("CREATE TABLE IF NOT EXISTS cd_sections(block_id varchar(24) PRIMARY KEY, visible boolean NOT NULL)");
        db.execute("CREATE TABLE IF NOT EXISTS cd_editors(email varchar(254) PRIMARY KEY)");
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_items(
                id varchar(36) PRIMARY KEY, section varchar(30) NOT NULL, title varchar(120) NOT NULL,
                region varchar(100) NOT NULL, detail varchar(1200) NOT NULL, source varchar(600) NOT NULL,
                status varchar(20) NOT NULL, updated bigint NOT NULL, revision integer NOT NULL)
            """);
        db.execute("CREATE TABLE IF NOT EXISTS cd_history(actor varchar(254), event varchar(250), updated bigint)");
    }
    List<String> hidden(){return db.queryForList("SELECT block_id FROM cd_sections WHERE visible=false",String.class);}
    @Transactional public synchronized void visibility(String actor,String block,boolean show){
        if(db.update("UPDATE cd_sections SET visible=? WHERE block_id=?",show,block)==0)db.update("INSERT INTO cd_sections(block_id,visible) VALUES(?,?)",block,show);
        audit(actor,(show?"Mostrar ":"Ocultar ")+block);
    }
    boolean ready(){return db!=null;}
    boolean editor(String email) {
        return ready() && !db.queryForList("SELECT email FROM cd_editors WHERE email=?",String.class,email).isEmpty();
    }
    List<String> editors(){return db.queryForList("SELECT email FROM cd_editors ORDER BY email",String.class);}
    List<Map<String,Object>> history(){
        return db.queryForList("SELECT actor,event,updated FROM cd_history WHERE event NOT LIKE 'Reportes · %' ORDER BY updated DESC LIMIT 100");
    }
    List<Map<String,Object>> items(){
        return db.queryForList("SELECT * FROM cd_items WHERE section<>'Reportes' ORDER BY updated DESC");
    }
    List<Map<String,Object>> published(){
        return db.queryForList("SELECT section,title,region,detail,source,updated FROM cd_items WHERE status='Publicado' AND section<>'Reportes' ORDER BY updated DESC");
    }
    void audit(String email,String event) {
        db.update("INSERT INTO cd_history(actor,event,updated) VALUES (?,?,?)",email,event,System.currentTimeMillis());
    }
    @Transactional
    public void permission(String actor,String email,boolean add) {
        if(add && !editor(email)) db.update("INSERT INTO cd_editors(email) VALUES (?)",email);
        if(!add) db.update("DELETE FROM cd_editors WHERE email=?",email);
        audit(actor,(add?"Alta de editor · ":"Retiro de editor · ")+email.substring(0,Math.min(220,email.length())));
    }

    @Transactional
    public String save(GestionApi.Item it,String actor,boolean admin,boolean citizen) {
        String id=it.id();
        long now=System.currentTimeMillis();
        if(id==null || id.isBlank()){
            id=UUID.randomUUID().toString();
            db.update("INSERT INTO cd_items(id,section,title,region,detail,source,status,updated,revision) VALUES(?,?,?,?,?,?,?,?,1)",
                id,it.section(),it.title(),it.region(),it.detail(),it.source(),it.status(),now);
        } else {
            if(citizen) throw new ResponseStatusException(BAD_REQUEST);
            int n=it.section().equals("Reportes")?db.update("""
                UPDATE cd_items SET status=?,updated=?,revision=revision+1
                WHERE id=? AND section='Reportes' AND revision=? AND (status IN ('Pendiente','En revisión') OR ?)
                """,it.status(),now,id,it.revision(),admin):db.update("""
                UPDATE cd_items SET title=?,region=?,detail=?,source=?,status=?,updated=?,revision=revision+1
                WHERE id=? AND section=? AND revision=? AND (status<>'Publicado' OR ?)
                """,it.title(),it.region(),it.detail(),it.source(),it.status(),now,id,it.section(),it.revision(),admin);
            if(n!=1) throw new ResponseStatusException(CONFLICT);
        }
        audit(actor,it.section()+" · "+it.status()+" · "+id);
        return id;
    }
}

