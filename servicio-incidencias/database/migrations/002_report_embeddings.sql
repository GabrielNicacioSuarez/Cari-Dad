-- Meteoro IA - migración 002: embeddings de reportes (BGE-M3 vía Ollama)
-- Ejecutar sobre una base que ya tenga database/schema.sql aplicado.
-- No requiere pgvector: el vector se guarda como DOUBLE PRECISION[] y la similitud
-- coseno se calcula en el backend sobre un conjunto pequeño de candidatos que
-- PostGIS ya filtró por distancia y tiempo.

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
