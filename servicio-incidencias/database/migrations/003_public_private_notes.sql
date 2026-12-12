-- Meteoro IA - migración 003: separar mensajes públicos de notas internas.
-- Preserva el significado anterior: decision_notes era el mensaje mostrado al ciudadano.
-- La columna pasa a llamarse public_message y se crea una nueva decision_notes privada.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'incident_reports'
           AND column_name = 'decision_notes'
    ) AND NOT EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'incident_reports'
           AND column_name = 'public_message'
    ) THEN
        ALTER TABLE incident_reports RENAME COLUMN decision_notes TO public_message;
    END IF;

    IF NOT EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'incident_reports'
           AND column_name = 'public_message'
    ) THEN
        ALTER TABLE incident_reports ADD COLUMN public_message TEXT;
    END IF;

    IF NOT EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'incident_reports'
           AND column_name = 'decision_notes'
    ) THEN
        ALTER TABLE incident_reports ADD COLUMN decision_notes TEXT;
    END IF;
END $$;
