-- Meteoro IA - migración 004: cola persistente de trabajos de IA.
-- Ejecutar después de las migraciones 001-003 y antes de desplegar esta versión.
-- Los trabajos sobreviven a reinicios del backend.

CREATE TABLE IF NOT EXISTS incident_ai_jobs (
    id BIGSERIAL PRIMARY KEY,
    report_id UUID NOT NULL UNIQUE REFERENCES incident_reports(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempts INTEGER NOT NULL DEFAULT 0,
    available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    locked_at TIMESTAMPTZ,
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_incident_ai_jobs_status
        CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'DEAD')),
    CONSTRAINT chk_incident_ai_jobs_attempts
        CHECK (attempts >= 0)
);

CREATE INDEX IF NOT EXISTS idx_incident_ai_jobs_ready
    ON incident_ai_jobs (available_at, created_at)
    WHERE status = 'PENDING';

CREATE INDEX IF NOT EXISTS idx_incident_ai_jobs_stale
    ON incident_ai_jobs (locked_at)
    WHERE status = 'PROCESSING';
