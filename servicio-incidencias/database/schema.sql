-- Meteoro IA - esquema inicial PostgreSQL + PostGIS
-- Ejecutar en una base de datos de desarrollo con permisos para habilitar PostGIS.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS incident_reports (
    id UUID PRIMARY KEY,
    tracking_code VARCHAR(80) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    occurred_at TIMESTAMPTZ NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    address_reference VARCHAR(500),

    suggested_category VARCHAR(50),
    confirmed_category VARCHAR(50),
    suggested_priority VARCHAR(20),
    confirmed_priority VARCHAR(20),

    status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
    ai_summary TEXT,
    ai_confidence NUMERIC(5,4),
    ai_model VARCHAR(120),

    decision_notes TEXT,
    public_message TEXT,
    reviewed_by VARCHAR(120),
    reviewed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_report_latitude
        CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_report_longitude
        CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT chk_report_ai_confidence
        CHECK (ai_confidence IS NULL OR ai_confidence BETWEEN 0 AND 1),
    CONSTRAINT chk_report_status
        CHECK (status IN (
            'RECEIVED',
            'AI_ANALYZED',
            'UNDER_REVIEW',
            'VERIFIED',
            'IN_PROGRESS',
            'RESOLVED',
            'REJECTED'
        )),
    CONSTRAINT chk_report_suggested_category
        CHECK (suggested_category IS NULL OR suggested_category IN (
            'FLOODING',
            'LANDSLIDE',
            'SEWER_OVERFLOW',
            'ROAD_BLOCKED',
            'INFRASTRUCTURE_DAMAGE',
            'PUBLIC_SERVICES_AFFECTED',
            'OTHER'
        )),
    CONSTRAINT chk_report_confirmed_category
        CHECK (confirmed_category IS NULL OR confirmed_category IN (
            'FLOODING',
            'LANDSLIDE',
            'SEWER_OVERFLOW',
            'ROAD_BLOCKED',
            'INFRASTRUCTURE_DAMAGE',
            'PUBLIC_SERVICES_AFFECTED',
            'OTHER'
        )),
    CONSTRAINT chk_report_suggested_priority
        CHECK (suggested_priority IS NULL OR suggested_priority IN (
            'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
        )),
    CONSTRAINT chk_report_confirmed_priority
        CHECK (confirmed_priority IS NULL OR confirmed_priority IN (
            'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
        ))
);

-- El backend administra latitud y longitud como columnas numéricas.
-- Este trigger mantiene la columna espacial para las consultas de PostGIS.
CREATE OR REPLACE FUNCTION set_incident_report_location()
RETURNS TRIGGER AS $$
BEGIN
    NEW.location :=
        ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_incident_report_location_insert ON incident_reports;
DROP TRIGGER IF EXISTS trg_set_incident_report_location_update ON incident_reports;

CREATE TRIGGER trg_set_incident_report_location_insert
BEFORE INSERT ON incident_reports
FOR EACH ROW
EXECUTE FUNCTION set_incident_report_location();

CREATE TRIGGER trg_set_incident_report_location_update
BEFORE UPDATE OF latitude, longitude ON incident_reports
FOR EACH ROW
EXECUTE FUNCTION set_incident_report_location();

CREATE INDEX IF NOT EXISTS idx_incident_reports_created_at
    ON incident_reports (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_incident_reports_status
    ON incident_reports (status);

CREATE INDEX IF NOT EXISTS idx_incident_reports_suggested_category
    ON incident_reports (suggested_category);

CREATE INDEX IF NOT EXISTS idx_incident_reports_location
    ON incident_reports USING GIST (location);

CREATE TABLE IF NOT EXISTS incident_evidence (
    id UUID PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
    storage_key VARCHAR(500) NOT NULL,
    original_filename VARCHAR(255),
    content_type VARCHAR(120) NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_evidence_report_id
    ON incident_evidence (report_id);

CREATE TABLE IF NOT EXISTS incident_ai_analyses (
    id UUID PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
    model_name VARCHAR(120) NOT NULL,
    suggested_category VARCHAR(50),
    suggested_priority VARCHAR(20),
    summary TEXT,
    confidence NUMERIC(5,4),
    related_report_ids JSONB NOT NULL DEFAULT '[]'::JSONB,
    raw_result JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_ai_analysis_confidence
        CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1)
);

CREATE INDEX IF NOT EXISTS idx_incident_ai_analyses_report_id
    ON incident_ai_analyses (report_id, created_at DESC);

CREATE TABLE IF NOT EXISTS incident_status_history (
    id UUID PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    note TEXT,
    actor_reference VARCHAR(120),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_status_history_report_id
    ON incident_status_history (report_id, changed_at DESC);

-- Embeddings semánticos de cada reporte (ver database/migrations/002_report_embeddings.sql).
CREATE TABLE IF NOT EXISTS incident_report_embeddings (
    report_id UUID PRIMARY KEY REFERENCES incident_reports(id) ON DELETE CASCADE,
    model_name VARCHAR(120) NOT NULL,
    dimensions INTEGER NOT NULL,
    embedding DOUBLE PRECISION[] NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_report_embedding_dimensions
        CHECK (dimensions > 0 AND cardinality(embedding) = dimensions)
);

CREATE INDEX IF NOT EXISTS idx_incident_report_embeddings_model
    ON incident_report_embeddings (model_name);

-- No guardar imágenes binarias en estas tablas: almacenar archivos fuera de Git.
-- La aplicación conserva en storage_key la referencia al archivo guardado.
