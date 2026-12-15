-- Tablas de Gestión (administración) y Comunidad (foro con mapa).
-- La aplicación las crea sola al arrancar (CREATE TABLE IF NOT EXISTS); este archivo
-- sirve para revisarlas o prepararlas a mano. Es seguro ejecutarlo varias veces.
BEGIN;
CREATE TABLE IF NOT EXISTS cd_editors(email varchar(254) PRIMARY KEY);
CREATE TABLE IF NOT EXISTS cd_items(
    id varchar(36) PRIMARY KEY, section varchar(30) NOT NULL, title varchar(120) NOT NULL,
    region varchar(100) NOT NULL, detail varchar(1200) NOT NULL, source varchar(600) NOT NULL,
    status varchar(20) NOT NULL, updated bigint NOT NULL, revision integer NOT NULL);
CREATE TABLE IF NOT EXISTS cd_history(actor varchar(254), event varchar(250), updated bigint);
CREATE TABLE IF NOT EXISTS cd_posts(
    id varchar(36) PRIMARY KEY, category varchar(20) NOT NULL, title varchar(120) NOT NULL,
    body varchar(1500) NOT NULL, alias varchar(40) NOT NULL, place varchar(120) NOT NULL,
    lat double precision NOT NULL, lng double precision NOT NULL, status varchar(12) NOT NULL,
    ai_source varchar(10) NOT NULL, created bigint NOT NULL);
CREATE TABLE IF NOT EXISTS cd_replies(
    id varchar(36) PRIMARY KEY, post_id varchar(36) NOT NULL REFERENCES cd_posts(id) ON DELETE CASCADE,
    alias varchar(40) NOT NULL, body varchar(600) NOT NULL, status varchar(12) NOT NULL, created bigint NOT NULL);
CREATE INDEX IF NOT EXISTS cd_posts_created ON cd_posts(created DESC);
CREATE INDEX IF NOT EXISTS cd_replies_post ON cd_replies(post_id);
-- Señales de moderación asistida (teléfono, correo, dirección, lenguaje ofensivo…).
ALTER TABLE cd_posts ADD COLUMN IF NOT EXISTS flags varchar(120) NOT NULL DEFAULT '';
ALTER TABLE cd_replies ADD COLUMN IF NOT EXISTS flags varchar(120) NOT NULL DEFAULT '';
COMMIT;
