# Arquitectura — Meteoro IA

## Procesamiento de IA

El registro ciudadano y la ejecución de modelos están desacoplados mediante una cola durable en PostgreSQL.

1. IncidentReportService.create guarda el reporte y la fila incident_ai_jobs dentro de la misma transacción.
2. AiJobQueueWorker consulta la cola con el intervalo configurable AI_QUEUE_POLL_MS.
3. AiJobQueue.claimNext reclama atómicamente un trabajo mediante FOR UPDATE SKIP LOCKED, compatible con más de una instancia del backend.
4. IncidentAIAnalysisJob ejecuta Qwen3 para clasificar y BGE-M3 para generar el embedding.
5. Los trabajos exitosos quedan en COMPLETED; los fallidos vuelven a PENDING con espera exponencial y hasta cinco intentos. Los agotados quedan en DEAD.
6. Si un proceso cae después de reclamar un trabajo, el estado PROCESSING puede recuperarse tras diez minutos.

La cola conserva los trabajos durante reinicios. La operación de análisis debe ser idempotente: un trabajo puede repetirse si el proceso cae después de completar la IA y antes de marcar la fila como COMPLETED.

## Estados de trabajos

- PENDING: esperando turno o reintento.
- PROCESSING: reclamado por un trabajador.
- COMPLETED: clasificación y embedding completados.
- DEAD: agotó los cinco intentos; requiere inspección operativa.

Consulta de inspección:

```sql
SELECT report_id, status, attempts, available_at, last_error, updated_at
FROM incident_ai_jobs
WHERE status IN ('PENDING', 'DEAD')
ORDER BY updated_at DESC;
```

Para reencolar manualmente un trabajo DEAD después de resolver la causa:

```sql
UPDATE incident_ai_jobs
SET status = 'PENDING', attempts = 0, available_at = NOW(),
    locked_at = NULL, last_error = NULL, updated_at = NOW()
WHERE report_id = 'UUID-DEL-REPORTE' AND status = 'DEAD';
```
