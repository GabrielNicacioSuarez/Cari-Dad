package pe.cibertec.prevencion;

import java.util.*;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CiudadanoStore {
    static final int MAX_CARDS_PER_USER = 10;

    static class CardLimitException extends RuntimeException {}
    static class UserNotFoundException extends RuntimeException {}

    record UserRow(String id, String email, String passwordHash, String displayName) {}

    record SosCard(
        String id,
        String fullName,
        String dni,
        String bloodType,
        String contactName,
        String contactPhone,
        String medicalNotes,
        String addressRef,
        String qrMode,
        long createdAt,
        long updatedAt
    ) {}

    record ContactRow(
        String id,
        String type,
        String typeLabel,
        String department,
        String province,
        String district,
        String name,
        String address,
        String phone,
        String dial,
        String hours,
        String notes,
        double lat,
        double lng,
        boolean verificado
    ) {}

    private static final String SOS_CARD_COLS =
        "id, full_name, dni, blood_type, contact_name, contact_phone, medical_notes, address_ref, qr_mode, created_at, updated_at";

    private static final RowMapper<SosCard> SOS_CARD_MAPPER = (rs, n) -> new SosCard(
        rs.getString("id"),
        rs.getString("full_name"),
        rs.getString("dni"),
        rs.getString("blood_type"),
        rs.getString("contact_name"),
        rs.getString("contact_phone"),
        rs.getString("medical_notes"),
        rs.getString("address_ref"),
        rs.getString("qr_mode"),
        rs.getLong("created_at"),
        rs.getLong("updated_at")
    );

    static final List<ContactRow> PILOT_CONTACTS = List.of(
        new ContactRow("hrdt", "salud", "Hospital Nivel III", "La Libertad", "Trujillo", "Trujillo",
            "Hospital Regional Docente de Trujillo", "Av. Mansiche 795, Trujillo", "(044) 231581", "044231581",
            "Emergencias 24 horas", "Atención de trauma, dengue con signos de alarma y emergencias críticas.", -8.1056, -79.0336, false),
        new ContactRow("belen", "salud", "Hospital Nivel III", "La Libertad", "Trujillo", "Trujillo",
            "Hospital Belén de Trujillo", "Jr. Bolívar 350, Centro Histórico", "(044) 245281", "044245281",
            "Emergencias 24 horas", "Emergencias generales, pediatría y materno-infantil.", -8.1135, -79.0298, false),
        new ContactRow("lazarte", "salud", "Hospital EsSalud", "La Libertad", "Trujillo", "Trujillo",
            "Hospital Víctor Lazarte Echegaray", "Prolongación Unión 1350, Trujillo", "(044) 216119", "044216119",
            "Emergencias 24 horas", "Emergencias médicas para asegurados y urgencias vitales.", -8.1089, -79.0152, false),
        new ContactRow("posta-porvenir", "salud", "Hospital Distrital", "La Libertad", "Trujillo", "El Porvenir",
            "Hospital Distrital Santa Isabel", "Av. Pumacahua 1250, El Porvenir", "(044) 401218", "044401218",
            "24 horas", "Primera respuesta médica cerca de la quebrada San Ildefonso.", -8.0812, -79.0021, false),
        new ContactRow("posta-esperanza", "salud", "Hospital Distrital", "La Libertad", "Trujillo", "La Esperanza",
            "Hospital Distrital Jerusalén", "Av. Egipto Cdra. 4, La Esperanza", "(044) 271492", "044271492",
            "24 horas", "Atención médica de urgencia y descarte febril de dengue.", -8.0758, -79.0448, false),
        new ContactRow("pnp-ayacucho", "policia", "Comisaría PNP", "La Libertad", "Trujillo", "Trujillo",
            "Comisaría PNP Ayacucho (Centro)", "Jr. Ayacucho 410, Trujillo", "(044) 291437", "044291437",
            "24 horas", "Seguridad ciudadana y apoyo ante emergencias en el centro de Trujillo.", -8.1112, -79.0265, false),
        new ContactRow("pnp-noria", "policia", "Comisaría PNP", "La Libertad", "Trujillo", "Trujillo",
            "Comisaría PNP La Noria", "Av. Villarreal Cdra. 6, La Noria", "(044) 217491", "044217491",
            "24 horas", "Patrullaje sectorial y coordinación de auxilio en zona este.", -8.1149, -79.0128, false),
        new ContactRow("pnp-victor-larco", "policia", "Comisaría PNP", "La Libertad", "Trujillo", "Víctor Larco",
            "Comisaría PNP Buenos Aires", "Av. Víctor Larco 1620, Buenos Aires", "(044) 285212", "044285212",
            "24 horas", "Auxilio en borde costero, oleajes anómalos y evacuación.", -8.1388, -79.0475, false),
        new ContactRow("pnp-porvenir", "policia", "Comisaría PNP", "La Libertad", "Trujillo", "El Porvenir",
            "Comisaría PNP Sánchez Carrión", "Calle Micaela Bastidas 820, El Porvenir", "(044) 400311", "044400311",
            "24 horas", "Primera línea de alerta y evacuación por activación de quebradas.", -8.0825, -79.0005, false),
        new ContactRow("bomberos-26", "bomberos", "Compañía de Bomberos", "La Libertad", "Trujillo", "Trujillo",
            "Cía. Bomberos Salvadora Trujillo N.° 26", "Av. España 505, Trujillo", "(044) 233333", "044233333",
            "24 horas", "Rescate vehicular, incendios urbanos y cables energizados caídos.", -8.1139, -79.0235, false),
        new ContactRow("bomberos-177", "bomberos", "Compañía de Bomberos", "La Libertad", "Trujillo", "El Porvenir",
            "Cía. Bomberos El Porvenir N.° 177", "Av. Sánchez Carrión, El Porvenir", "(044) 402116", "044402116",
            "24 horas", "Rescate en inundaciones, lodo y derrumbes en sector norte-este.", -8.084, -79.004, false),
        new ContactRow("hidrandina", "servicios", "Riesgo Eléctrico", "La Libertad", "Trujillo", "Trujillo",
            "Hidrandina · Emergencias Eléctricas", "Jr. San Martín 831, Trujillo", "0800-1-0027", "080010027",
            "24 horas · Línea gratuita", "Reporta cables caídos, postes inclinados o chispazos. Mantente a 10 metros.", -8.1101, -79.0291, false),
        new ContactRow("sedalib", "servicios", "Agua y Alcantarillado", "La Libertad", "Trujillo", "Trujillo",
            "Sedalib · Emergencias de Desagüe", "Av. Federico Villarreal 1300, Trujillo", "(044) 480555", "044480555",
            "24 horas", "Reporta buzones sin tapa, colapso de desagües y aniegos contaminados.", -8.1162, -79.0079, false)
    );

    private final JdbcTemplate db;

    CiudadanoStore(ObjectProvider<JdbcTemplate> provider) {
        this.db = provider.getIfAvailable();
        if (db == null) return;
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_users (
                id varchar(36) PRIMARY KEY,
                email varchar(254) NOT NULL UNIQUE,
                password_hash varchar(100) NOT NULL,
                display_name varchar(80) NOT NULL DEFAULT '',
                created_at bigint NOT NULL
            )
            """);
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_sos_cards (
                id varchar(36) PRIMARY KEY,
                user_id varchar(36) NOT NULL REFERENCES cd_users(id) ON DELETE CASCADE,
                full_name varchar(120) NOT NULL DEFAULT '',
                dni varchar(8) NOT NULL DEFAULT '',
                blood_type varchar(4) NOT NULL DEFAULT '',
                contact_name varchar(100) NOT NULL DEFAULT '',
                contact_phone varchar(30) NOT NULL DEFAULT '',
                medical_notes varchar(240) NOT NULL DEFAULT '',
                address_ref varchar(200) NOT NULL DEFAULT '',
                qr_mode varchar(10) NOT NULL DEFAULT 'vcard',
                created_at bigint NOT NULL,
                updated_at bigint NOT NULL
            )
            """);
        if (isPostgres()) {
            migrateSosCardsPostgres();
        }
        db.execute("CREATE INDEX IF NOT EXISTS cd_sos_cards_user_updated ON cd_sos_cards(user_id, updated_at DESC)");
        db.execute("""
            CREATE TABLE IF NOT EXISTS cd_contacts (
                id varchar(40) PRIMARY KEY,
                type varchar(20) NOT NULL,
                type_label varchar(60) NOT NULL,
                department varchar(60) NOT NULL,
                province varchar(60) NOT NULL,
                district varchar(60) NOT NULL,
                ubigeo char(6),
                name varchar(140) NOT NULL,
                address varchar(180) NOT NULL,
                phone varchar(30) NOT NULL,
                dial varchar(20) NOT NULL,
                hours varchar(80) NOT NULL,
                notes varchar(280) NOT NULL,
                lat double precision NOT NULL,
                lng double precision NOT NULL,
                verificado boolean NOT NULL DEFAULT false
            )
            """);
        seedContactsIfEmpty();
        db.update("UPDATE cd_contacts SET district='Trujillo' WHERE id='hidrandina' AND district='La Libertad'");
    }

    private boolean isPostgres() {
        try {
            var ds = db.getDataSource();
            if (ds == null) return false;
            try (var conn = ds.getConnection()) {
                return conn.getMetaData().getDatabaseProductName().toLowerCase(Locale.ROOT).contains("postgresql");
            }
        } catch (Exception e) {
            return false;
        }
    }

    private void migrateSosCardsPostgres() {
        db.execute("""
            DO $$
            DECLARE
                pk_name text;
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'ice_name'
                ) AND NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'contact_name'
                ) THEN
                    ALTER TABLE cd_sos_cards RENAME COLUMN ice_name TO contact_name;
                END IF;

                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'ice_phone'
                ) AND NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'contact_phone'
                ) THEN
                    ALTER TABLE cd_sos_cards RENAME COLUMN ice_phone TO contact_phone;
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'created_at'
                ) THEN
                    ALTER TABLE cd_sos_cards ADD COLUMN created_at bigint NOT NULL DEFAULT 0;
                    UPDATE cd_sos_cards SET created_at = updated_at WHERE created_at = 0;
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'cd_sos_cards' AND column_name = 'id'
                ) THEN
                    ALTER TABLE cd_sos_cards ADD COLUMN id varchar(36);
                    UPDATE cd_sos_cards SET id = gen_random_uuid()::text WHERE id IS NULL;
                    ALTER TABLE cd_sos_cards ALTER COLUMN id SET NOT NULL;

                    SELECT conname INTO pk_name
                    FROM pg_constraint
                    WHERE conrelid = 'cd_sos_cards'::regclass AND contype = 'p';
                    IF pk_name IS NOT NULL THEN
                        EXECUTE format('ALTER TABLE cd_sos_cards DROP CONSTRAINT %I', pk_name);
                    END IF;
                    ALTER TABLE cd_sos_cards ADD CONSTRAINT cd_sos_cards_pkey PRIMARY KEY (id);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = 'cd_sos_cards'::regclass AND contype = 'c'
                      AND pg_get_constraintdef(oid) LIKE '%qr_mode%'
                ) THEN
                    ALTER TABLE cd_sos_cards
                        ADD CONSTRAINT cd_sos_cards_qr_mode_check CHECK (qr_mode IN ('vcard', 'gps'));
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = 'cd_sos_cards'::regclass AND contype = 'c'
                      AND pg_get_constraintdef(oid) LIKE '%dni%'
                ) THEN
                    ALTER TABLE cd_sos_cards
                        ADD CONSTRAINT cd_sos_cards_dni_check CHECK (dni = '' OR dni ~ '^[0-9]{1,8}$');
                END IF;
            END $$;
            """);
    }

    private void seedContactsIfEmpty() {
        Integer count = db.queryForObject("SELECT COUNT(*) FROM cd_contacts", Integer.class);
        if (count != null && count > 0) return;
        for (ContactRow c : PILOT_CONTACTS) {
            db.update("""
                INSERT INTO cd_contacts
                (id,type,type_label,department,province,district,ubigeo,name,address,phone,dial,hours,notes,lat,lng,verificado)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                c.id(), c.type(), c.typeLabel(), c.department(), c.province(), c.district(), null,
                c.name(), c.address(), c.phone(), c.dial(), c.hours(), c.notes(), c.lat(), c.lng(), c.verificado());
        }
    }

    boolean ready() {
        return db != null;
    }

    Optional<UserRow> findUserById(String id) {
        var rows = db.query(
            "SELECT id, email, password_hash, display_name FROM cd_users WHERE id=?",
            (rs, n) -> new UserRow(
                rs.getString("id"),
                rs.getString("email"),
                rs.getString("password_hash"),
                rs.getString("display_name")
            ),
            id
        );
        return rows.stream().findFirst();
    }

    Optional<UserRow> findUserByEmail(String email) {
        var rows = db.query(
            "SELECT id, email, password_hash, display_name FROM cd_users WHERE email=?",
            (rs, n) -> new UserRow(
                rs.getString("id"),
                rs.getString("email"),
                rs.getString("password_hash"),
                rs.getString("display_name")
            ),
            email
        );
        return rows.stream().findFirst();
    }

    @Transactional
    public UserRow createUser(String email, String passwordHash, String displayName) {
        String id = UUID.randomUUID().toString();
        long now = System.currentTimeMillis();
        db.update(
            "INSERT INTO cd_users (id, email, password_hash, display_name, created_at) VALUES (?,?,?,?,?)",
            id, email, passwordHash, displayName, now
        );
        return new UserRow(id, email, passwordHash, displayName);
    }

    List<SosCard> listCards(String userId) {
        return db.query(
            "SELECT " + SOS_CARD_COLS + " FROM cd_sos_cards WHERE user_id=? ORDER BY updated_at DESC, created_at DESC",
            SOS_CARD_MAPPER,
            userId
        );
    }

    @Transactional
    public SosCard createCard(String userId, SosCard card) {
        try {
            db.queryForObject("SELECT id FROM cd_users WHERE id=? FOR UPDATE", String.class, userId);
        } catch (EmptyResultDataAccessException e) {
            throw new UserNotFoundException();
        }
        Integer count = db.queryForObject("SELECT COUNT(*) FROM cd_sos_cards WHERE user_id=?", Integer.class, userId);
        if (count != null && count >= MAX_CARDS_PER_USER) {
            throw new CardLimitException();
        }
        String id = UUID.randomUUID().toString();
        long now = System.currentTimeMillis();
        db.update("""
            INSERT INTO cd_sos_cards
            (id, user_id, full_name, dni, blood_type, contact_name, contact_phone, medical_notes, address_ref, qr_mode, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            id, userId, card.fullName(), card.dni(), card.bloodType(), card.contactName(), card.contactPhone(),
            card.medicalNotes(), card.addressRef(), card.qrMode(), now, now
        );
        return new SosCard(
            id, card.fullName(), card.dni(), card.bloodType(), card.contactName(), card.contactPhone(),
            card.medicalNotes(), card.addressRef(), card.qrMode(), now, now
        );
    }

    @Transactional
    public Optional<SosCard> updateCard(String userId, String cardId, SosCard card) {
        long now = System.currentTimeMillis();
        int updated = db.update("""
            UPDATE cd_sos_cards
            SET full_name=?, dni=?, blood_type=?, contact_name=?, contact_phone=?, medical_notes=?, address_ref=?, qr_mode=?, updated_at=?
            WHERE id=? AND user_id=?
            """,
            card.fullName(), card.dni(), card.bloodType(), card.contactName(), card.contactPhone(),
            card.medicalNotes(), card.addressRef(), card.qrMode(), now, cardId, userId
        );
        if (updated == 0) return Optional.empty();
        var rows = db.query(
            "SELECT " + SOS_CARD_COLS + " FROM cd_sos_cards WHERE id=? AND user_id=?",
            SOS_CARD_MAPPER,
            cardId, userId
        );
        return rows.stream().findFirst();
    }

    @Transactional
    public boolean deleteCard(String userId, String cardId) {
        return db.update("DELETE FROM cd_sos_cards WHERE id=? AND user_id=?", cardId, userId) > 0;
    }

    List<ContactRow> listContacts() {
        if (db == null) return PILOT_CONTACTS;
        return db.query("""
            SELECT id, type, type_label, department, province, district, name, address, phone, dial, hours, notes, lat, lng, verificado
            FROM cd_contacts
            ORDER BY CASE type
                WHEN 'salud' THEN 1
                WHEN 'policia' THEN 2
                WHEN 'bomberos' THEN 3
                ELSE 4 END, name
            """,
            (rs, n) -> new ContactRow(
                rs.getString("id"),
                rs.getString("type"),
                rs.getString("type_label"),
                rs.getString("department"),
                rs.getString("province"),
                rs.getString("district"),
                rs.getString("name"),
                rs.getString("address"),
                rs.getString("phone"),
                rs.getString("dial"),
                rs.getString("hours"),
                rs.getString("notes"),
                rs.getDouble("lat"),
                rs.getDouble("lng"),
                rs.getBoolean("verificado")
            )
        );
    }
}
