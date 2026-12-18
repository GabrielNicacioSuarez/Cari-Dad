-- Cuentas ciudadanas opcionales (múltiples tarjetas SOS) y directorio de contactos.
-- Mantiene intactas las tablas de Prevención (001) y Gestión/Comunidad (002).
BEGIN;

CREATE TABLE IF NOT EXISTS cd_users (
    id varchar(36) PRIMARY KEY,
    email varchar(254) NOT NULL UNIQUE,
    password_hash varchar(100) NOT NULL,
    display_name varchar(80) NOT NULL DEFAULT '',
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS cd_sos_cards (
    id varchar(36) PRIMARY KEY,
    user_id varchar(36) NOT NULL REFERENCES cd_users(id) ON DELETE CASCADE,
    full_name varchar(120) NOT NULL DEFAULT '',
    dni varchar(8) NOT NULL DEFAULT '' CHECK (dni = '' OR dni ~ '^[0-9]{1,8}$'),
    blood_type varchar(4) NOT NULL DEFAULT '',
    contact_name varchar(100) NOT NULL DEFAULT '',
    contact_phone varchar(30) NOT NULL DEFAULT '',
    medical_notes varchar(240) NOT NULL DEFAULT '',
    address_ref varchar(200) NOT NULL DEFAULT '',
    qr_mode varchar(10) NOT NULL DEFAULT 'vcard' CHECK (qr_mode IN ('vcard', 'gps')),
    created_at bigint NOT NULL,
    updated_at bigint NOT NULL
);

-- Migración idempotente desde el esquema anterior (1 tarjeta por usuario y columnas ice_*).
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

CREATE INDEX IF NOT EXISTS cd_sos_cards_user_updated ON cd_sos_cards(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS cd_contacts (
    id varchar(40) PRIMARY KEY,
    type varchar(20) NOT NULL CHECK (type IN ('salud', 'policia', 'bomberos', 'servicios')),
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
    lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
    verificado boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS cd_contacts_zone ON cd_contacts(department, province, district);
CREATE INDEX IF NOT EXISTS cd_contacts_type ON cd_contacts(type);

INSERT INTO cd_contacts (id, type, type_label, department, province, district, ubigeo, name, address, phone, dial, hours, notes, lat, lng, verificado) VALUES
('hrdt', 'salud', 'Hospital Nivel III', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Hospital Regional Docente de Trujillo', 'Av. Mansiche 795, Trujillo', '(044) 231581', '044231581', 'Emergencias 24 horas', 'Atención de trauma, dengue con signos de alarma y emergencias críticas.', -8.1056, -79.0336, false),
('belen', 'salud', 'Hospital Nivel III', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Hospital Belén de Trujillo', 'Jr. Bolívar 350, Centro Histórico', '(044) 245281', '044245281', 'Emergencias 24 horas', 'Emergencias generales, pediatría y materno-infantil.', -8.1135, -79.0298, false),
('lazarte', 'salud', 'Hospital EsSalud', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Hospital Víctor Lazarte Echegaray', 'Prolongación Unión 1350, Trujillo', '(044) 216119', '044216119', 'Emergencias 24 horas', 'Emergencias médicas para asegurados y urgencias vitales.', -8.1089, -79.0152, false),
('posta-porvenir', 'salud', 'Hospital Distrital', 'La Libertad', 'Trujillo', 'El Porvenir', NULL, 'Hospital Distrital Santa Isabel', 'Av. Pumacahua 1250, El Porvenir', '(044) 401218', '044401218', '24 horas', 'Primera respuesta médica cerca de la quebrada San Ildefonso.', -8.0812, -79.0021, false),
('posta-esperanza', 'salud', 'Hospital Distrital', 'La Libertad', 'Trujillo', 'La Esperanza', NULL, 'Hospital Distrital Jerusalén', 'Av. Egipto Cdra. 4, La Esperanza', '(044) 271492', '044271492', '24 horas', 'Atención médica de urgencia y descarte febril de dengue.', -8.0758, -79.0448, false),
('pnp-ayacucho', 'policia', 'Comisaría PNP', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Comisaría PNP Ayacucho (Centro)', 'Jr. Ayacucho 410, Trujillo', '(044) 291437', '044291437', '24 horas', 'Seguridad ciudadana y apoyo ante emergencias en el centro de Trujillo.', -8.1112, -79.0265, false),
('pnp-noria', 'policia', 'Comisaría PNP', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Comisaría PNP La Noria', 'Av. Villarreal Cdra. 6, La Noria', '(044) 217491', '044217491', '24 horas', 'Patrullaje sectorial y coordinación de auxilio en zona este.', -8.1149, -79.0128, false),
('pnp-victor-larco', 'policia', 'Comisaría PNP', 'La Libertad', 'Trujillo', 'Víctor Larco', NULL, 'Comisaría PNP Buenos Aires', 'Av. Víctor Larco 1620, Buenos Aires', '(044) 285212', '044285212', '24 horas', 'Auxilio en borde costero, oleajes anómalos y evacuación.', -8.1388, -79.0475, false),
('pnp-porvenir', 'policia', 'Comisaría PNP', 'La Libertad', 'Trujillo', 'El Porvenir', NULL, 'Comisaría PNP Sánchez Carrión', 'Calle Micaela Bastidas 820, El Porvenir', '(044) 400311', '044400311', '24 horas', 'Primera línea de alerta y evacuación por activación de quebradas.', -8.0825, -79.0005, false),
('bomberos-26', 'bomberos', 'Compañía de Bomberos', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Cía. Bomberos Salvadora Trujillo N.° 26', 'Av. España 505, Trujillo', '(044) 233333', '044233333', '24 horas', 'Rescate vehicular, incendios urbanos y cables energizados caídos.', -8.1139, -79.0235, false),
('bomberos-177', 'bomberos', 'Compañía de Bomberos', 'La Libertad', 'Trujillo', 'El Porvenir', NULL, 'Cía. Bomberos El Porvenir N.° 177', 'Av. Sánchez Carrión, El Porvenir', '(044) 402116', '044402116', '24 horas', 'Rescate en inundaciones, lodo y derrumbes en sector norte-este.', -8.084, -79.004, false),
('hidrandina', 'servicios', 'Riesgo Eléctrico', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Hidrandina · Emergencias Eléctricas', 'Jr. San Martín 831, Trujillo', '0800-1-0027', '080010027', '24 horas · Línea gratuita', 'Reporta cables caídos, postes inclinados o chispazos. Mantente a 10 metros.', -8.1101, -79.0291, false),
('sedalib', 'servicios', 'Agua y Alcantarillado', 'La Libertad', 'Trujillo', 'Trujillo', NULL, 'Sedalib · Emergencias de Desagüe', 'Av. Federico Villarreal 1300, Trujillo', '(044) 480555', '044480555', '24 horas', 'Reporta buzones sin tapa, colapso de desagües y aniegos contaminados.', -8.1162, -79.0079, false)
ON CONFLICT (id) DO NOTHING;

-- Corrige el distrito erróneo de Hidrandina en bases ya pobladas.
UPDATE cd_contacts SET district = 'Trujillo' WHERE id = 'hidrandina' AND district = 'La Libertad';

COMMIT;
