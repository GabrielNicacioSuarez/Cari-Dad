package pe.cibertec.prevencion;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;

final class LocalDistricts {
    static void install(JdbcTemplate db){
        db.execute("CREATE TABLE IF NOT EXISTS distrito(ubigeo char(6) PRIMARY KEY,departamento text,provincia text,nombre text)");
        if(db.queryForObject("SELECT count(*) FROM distrito",Integer.class)==0){
            var list=Json.rows(Json.MAPPER.readValue(Json.resource("pilot/territorios.json"),List.class));
            db.batchUpdate("MERGE INTO distrito KEY(ubigeo) VALUES(?,?,?,?)",list.stream().map(x->
                new Object[]{x.get("ubigeo"),x.get("department"),x.get("province"),x.get("district")}).toList());
        }
        db.execute("""
CREATE TABLE IF NOT EXISTS cd_emergency_alerts (
    id uuid PRIMARY KEY,
    ubigeo char(6) NOT NULL REFERENCES distrito(ubigeo),
    phenomenon text NOT NULL CHECK (phenomenon IN ('Huaico','Desborde de quebrada','Inundación','Deslizamiento','Otro')),
    title varchar(120) NOT NULL,
    sector varchar(150) NOT NULL,
    detail varchar(700) NOT NULL,
    instructions varchar(400) NOT NULL,
    phase text NOT NULL CHECK (phase IN ('Inminente','En curso')),
    risk text NOT NULL CHECK (risk IN ('Bajo','Moderado','Alto')),
    updated_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    closed_at timestamp with time zone,
    updated_by varchar(254) NOT NULL,
    revision integer NOT NULL DEFAULT 1,
    CHECK (expires_at > updated_at OR closed_at IS NOT NULL)
);
            """);
    }
}
