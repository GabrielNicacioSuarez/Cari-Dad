package pe.cibertec.prevencion;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
class ComunidadStore {
    private final JdbcTemplate db;
    ComunidadStore(ObjectProvider<JdbcTemplate> provider, org.springframework.core.env.Environment env){
        db=LocalPanel.database(provider.getIfAvailable(),env);
        if(db==null) return;
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_posts(
                id varchar(36) PRIMARY KEY, category varchar(20) NOT NULL, title varchar(120) NOT NULL,
                body varchar(1500) NOT NULL, alias varchar(40) NOT NULL, place varchar(120) NOT NULL,
                lat double precision NOT NULL, lng double precision NOT NULL, status varchar(12) NOT NULL,
                ai_source varchar(10) NOT NULL, created bigint NOT NULL)
            """);
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_replies(
                id varchar(36) PRIMARY KEY, post_id varchar(36) NOT NULL REFERENCES cd_posts(id) ON DELETE CASCADE,
                alias varchar(40) NOT NULL, body varchar(600) NOT NULL, status varchar(12) NOT NULL, created bigint NOT NULL)
            """);
        db.execute("ALTER TABLE cd_posts ADD COLUMN IF NOT EXISTS flags varchar(120) NOT NULL DEFAULT ''");
        db.execute("ALTER TABLE cd_replies ADD COLUMN IF NOT EXISTS flags varchar(120) NOT NULL DEFAULT ''");
        db.execute("CREATE INDEX IF NOT EXISTS cd_posts_created ON cd_posts(created DESC)");
        db.execute("CREATE INDEX IF NOT EXISTS cd_replies_post ON cd_replies(post_id)");
    }
    boolean ready(){return db!=null;}

    List<Map<String,Object>> posts(boolean all,String category,Long from,Long to,String q){
        var sql=new StringBuilder("SELECT id,category,title,body,alias,place,lat,lng,status,ai_source,flags,created FROM cd_posts WHERE 1=1");
        var args=new ArrayList<Object>();
        if(!all) sql.append(" AND status='Publicado'");
        if(category!=null && !category.isBlank()){sql.append(" AND category=?");args.add(category);}
        if(from!=null){sql.append(" AND created>=?");args.add(from);}
        if(to!=null){sql.append(" AND created<=?");args.add(to);}
        if(q!=null && !q.isBlank()){
            sql.append(" AND (lower(title) LIKE ? OR lower(body) LIKE ? OR lower(place) LIKE ?)");
            var like="%"+q.trim().toLowerCase(Locale.ROOT).replace("%","").replace("_","")+"%";
            args.add(like);args.add(like);args.add(like);
        }
        sql.append(" ORDER BY created DESC LIMIT 300");
        var rows=db.queryForList(sql.toString(),args.toArray());
        if(rows.isEmpty()) return rows;
        var ids=rows.stream().map(r->(String)r.get("id")).collect(Collectors.toList());
        var marks=String.join(",",Collections.nCopies(ids.size(),"?"));
        var replies=db.queryForList("SELECT id,post_id,alias,body,status,flags,created FROM cd_replies WHERE post_id IN ("+marks+")"
            +(all?"":" AND status='Publicado'")+" ORDER BY created",ids.toArray());
        var byPost=new HashMap<String,List<Map<String,Object>>>();
        for(var r:replies) byPost.computeIfAbsent((String)r.get("post_id"),k->new ArrayList<>()).add(r);
        for(var p:rows) p.put("replies",byPost.getOrDefault((String)p.get("id"),List.of()));
        return rows;
    }
    String addPost(String category,String title,String body,String alias,String place,double lat,double lng,String aiSource,String flags,String status){
        var id=UUID.randomUUID().toString();
        db.update("INSERT INTO cd_posts(id,category,title,body,alias,place,lat,lng,status,ai_source,flags,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            id,category,title,body,alias,place,lat,lng,status,aiSource,flags,System.currentTimeMillis());
        return id;
    }
    /** Devuelve false si la publicación no existe o está oculta. */
    boolean addReply(String postId,String alias,String body,String flags,String status){
        int n=db.queryForObject("SELECT count(*) FROM cd_posts WHERE id=? AND status='Publicado'",Integer.class,postId);
        if(n==0) return false;
        db.update("INSERT INTO cd_replies(id,post_id,alias,body,status,flags,created) VALUES(?,?,?,?,?,?,?)",
            UUID.randomUUID().toString(),postId,alias,body,status,flags,System.currentTimeMillis());
        return true;
    }
    boolean setPostStatus(String id,String status){return db.update("UPDATE cd_posts SET status=? WHERE id=?",status,id)==1;}
    boolean setReplyStatus(String id,String status){return db.update("UPDATE cd_replies SET status=? WHERE id=?",status,id)==1;}
    boolean setCategory(String id,String category){return db.update("UPDATE cd_posts SET category=? WHERE id=?",category,id)==1;}
    boolean deletePost(String id){return db.update("DELETE FROM cd_posts WHERE id=?",id)==1;}
}
