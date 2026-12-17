BEGIN;
CREATE TABLE IF NOT EXISTS fuente (id text PRIMARY KEY, entidad text NOT NULL, titulo text NOT NULL, url text NOT NULL, fecha_revision date NOT NULL, periodo text);
CREATE TABLE IF NOT EXISTS distrito (ubigeo char(6) PRIMARY KEY CHECK(ubigeo ~ '^[0-9]{6}$'), departamento text NOT NULL, provincia text NOT NULL, nombre text NOT NULL);
CREATE TABLE IF NOT EXISTS contenido (tipo text NOT NULL, id text NOT NULL, datos jsonb NOT NULL, PRIMARY KEY(tipo,id));
CREATE TABLE IF NOT EXISTS aviso (id text PRIMARY KEY, datos jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS aviso_distrito (aviso_id text REFERENCES aviso ON DELETE CASCADE, ubigeo char(6) REFERENCES distrito, PRIMARY KEY(aviso_id,ubigeo));
CREATE TABLE IF NOT EXISTS corte_dengue (id text PRIMARY KEY, datos jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS dengue_semanal (corte_id text REFERENCES corte_dengue, ubigeo char(6) REFERENCES distrito, anio int NOT NULL, semana int CHECK(semana BETWEEN 1 AND 53), casos int CHECK(casos>=0), motivo text, PRIMARY KEY(corte_id,ubigeo,anio,semana));
CREATE TABLE IF NOT EXISTS sincronizacion (id text PRIMARY KEY, datos jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS cuarentena_aviso (id text PRIMARY KEY, motivo text NOT NULL, datos jsonb, revisado_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS capa_mapa (id text PRIMARY KEY, datos jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS capa_distrito (capa_id text REFERENCES capa_mapa, ubigeo char(6) REFERENCES distrito, PRIMARY KEY(capa_id,ubigeo));
CREATE TABLE IF NOT EXISTS prevencion_edicion (
    tipo text NOT NULL,
    id text NOT NULL,
    revision integer NOT NULL,
    editor text NOT NULL,
    actualizado timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(tipo,id)
);
COMMIT;
