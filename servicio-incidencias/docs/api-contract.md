# Contrato inicial de API — Meteoro IA

Este documento define el contrato entre el portal Angular, el backend Meteoro IA y los módulos de otros equipos. Es una primera versión de trabajo; se actualizará al implementar y probar los endpoints.

## Convenciones

- Base path: `/api/v1`
- Formato de intercambio: JSON UTF-8.
- Fechas y horas: ISO 8601 en UTC.
- Identificadores internos: UUID.
- Coordenadas: latitud y longitud WGS84.
- Los endpoints administrativos requieren el encabezado `X-Admin-Key` (clave compartida del prototipo).
- No exponer datos personales ni notas internas en consultas públicas. `publicMessage` y `internalNote` son campos separados.

## Catálogos

### Categoría

`FLOODING`, `LANDSLIDE`, `SEWER_OVERFLOW`, `ROAD_BLOCKED`, `INFRASTRUCTURE_DAMAGE`, `PUBLIC_SERVICES_AFFECTED`, `OTHER`.

### Prioridad sugerida

`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.

### Estado

`RECEIVED`, `AI_ANALYZED`, `UNDER_REVIEW`, `VERIFIED`, `IN_PROGRESS`, `RESOLVED`, `REJECTED`.

## 1. Registrar reporte ciudadano

`POST /api/v1/reports`

Request:

```json
{
  "description": "El agua de la lluvia se está acumulando frente a varias viviendas.",
  "occurredAt": "2026-12-09T17:30:00Z",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "addressReference": "Referencia proporcionada por el ciudadano"
}
```

`occurredAt` y `addressReference` pueden ser nulos si el ciudadano no conoce esos datos. La descripción y la ubicación deben validarse antes de registrar.

Response — `201 Created`:

```json
{
  "reportId": "uuid",
  "trackingCode": "codigo-no-secuencial",
  "status": "RECEIVED",
  "suggestedCategory": null,
  "suggestedPriority": null,
  "aiSummary": null,
  "aiConfidence": null,
  "createdAt": "2026-12-09T18:00:00Z",
  "relatedReportsCount": null
}
```

`relatedReportsCount` es `null` en la respuesta inicial porque BGE-M3 trabaja en segundo plano. El código de seguimiento se devuelve inmediatamente después de persistir el reporte. Mientras Qwen3 analiza el texto, el estado es `RECEIVED`; si la clasificación es válida, pasa a `AI_ANALYZED`. Si Qwen falla, permanece en `RECEIVED` y el fallo se registra en el backend. BGE-M3 genera el embedding de forma independiente y sus fallos pueden recuperarse mediante backfill. La respuesta pública no expone reportes de otros ciudadanos, solo el conteo cuando esté disponible en una futura consulta administrativa.

El código de seguimiento debe ser difícil de adivinar. La creación está limitada por IP: por defecto 10 solicitudes por ventana de 60 segundos. Al superar el límite responde `429 Too Many Requests` con `Retry-After`. Este límite vive en memoria de cada instancia; para varias instancias debe moverse a un gateway o almacén compartido. La consulta pública asociada solo devuelve información no sensible.

## 2. Adjuntar evidencia

`POST /api/v1/reports/{reportId}/evidence`

- Content-Type: `multipart/form-data`.
- Campo: `file`.
- El backend valida la firma real y decodifica la imagen; no confía en la extensión ni en el `Content-Type` del navegador.
- Formatos aceptados: JPEG y PNG; máximo 5 archivos por reporte, 5 MB por archivo y 20 megapíxeles por imagen.
- Se normalizan los píxeles para eliminar metadatos EXIF antes del almacenamiento.
- Los archivos se guardan fuera del repositorio en `~/meteoro-evidence` por defecto (configurable con `EVIDENCE_STORAGE_DIR`).

Response — `201 Created`:

```json
{
  "id": "uuid",
  "originalFilename": "inundacion-calle.png",
  "contentType": "image/png",
  "uploadedAt": "2026-12-12T18:02:00Z"
}
```

El reporte debe existir y el máximo de 5 evidencias se comprueba bajo bloqueo de la fila del reporte para evitar cargas concurrentes por encima del límite. La ruta pública solo permite escribir una imagen; la lectura está reservada a administración.

### Consultar una evidencia desde administración

`GET /api/v1/admin/reports/{reportId}/evidence/{evidenceId}/content`

Requiere el encabezado `X-Admin-Key`. Devuelve el contenido JPEG o PNG con `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`. Los metadatos aparecen en el detalle administrativo del reporte. La consulta pública de seguimiento nunca devuelve rutas ni contenido de fotografías.

## 3. Consultar estado público

`GET /api/v1/public/reports/{trackingCode}`

Response — `200 OK`:

```json
{
  "trackingCode": "codigo-no-secuencial",
  "status": "AI_ANALYZED",
  "category": "FLOODING",
  "createdAt": "2026-12-09T18:00:00Z",
  "lastUpdatedAt": "2026-12-09T18:03:00Z"
}
```

La respuesta expone únicamente el estado, categoría, fechas y el campo `publicNote` (procedente de `public_message`). No incluir nombre, teléfono, correo, evidencia privada, `decision_notes`, descripción, ubicación precisa ni información de otros ciudadanos.

## 4. Listar reportes para administración

`GET /api/v1/admin/reports?status=UNDER_REVIEW&page=0&size=20`

Implementado con paginación y filtro por estado. Requiere el encabezado `X-Admin-Key`.

## 5. Consultar detalle administrativo

`GET /api/v1/admin/reports/{reportId}`

Devuelve descripción, ubicación, historial, análisis de IA y decisiones humanas, incluidos `decisionNotes` (internas) y `publicMessage` (visible en el seguimiento ciudadano). Requiere `X-Admin-Key`.

## 6. Consultar reportes para mapa

`GET /api/v1/admin/reports/map?status=IN_PROGRESS&category=FLOODING`

**Implementado.** Requiere el encabezado `X-Admin-Key`. Los parámetros `status` y `category` son opcionales. El endpoint devuelve como máximo 500 puntos ordenados por fecha de registro descendente y agrega `total` y `truncated` para indicar si existen más resultados. La categoría aplicada al filtro es la confirmada, o la sugerida por IA cuando aún no se ha confirmado.

Response — `200 OK`:

```json
{
  "items": [
    {
      "id": "uuid",
      "trackingCode": "codigo-no-secuencial",
      "status": "IN_PROGRESS",
      "category": "FLOODING",
      "priority": "HIGH",
      "latitude": -8.0800,
      "longitude": -79.0500,
      "createdAt": "2026-12-12T18:00:00Z"
    }
  ],
  "total": 1,
  "truncated": false
}
```

No devuelve descripción, dirección de referencia, notas públicas/privadas, evidencias ni datos de contacto. Las coordenadas exactas están disponibles solo al personal con la clave administrativa; nunca deben añadirse al endpoint público de seguimiento.

## 6.1. Consultar reportes posiblemente relacionados

`GET /api/v1/admin/reports/{reportId}/related`

Implementado. Combina tres señales:

1. **Ubicación** (PostGIS `ST_DWithin`): solo candidatos dentro de `radiusMeters` (por defecto 1000 m).
2. **Tiempo**: fecha del incidente (`occurredAt`, o `createdAt` si no se indicó) dentro de `timeWindowHours` (por defecto 72 h).
3. **Texto**: similitud coseno entre embeddings BGE-M3; mínimo `minSemanticSimilarity` (por defecto 0.70).

Puntuación = `0.60 × similitud del texto + 0.25 × cercanía + 0.15 × cercanía temporal`. Se devuelven como máximo 5 sugerencias con puntuación ≥ 0.60, ordenadas de mayor a menor. Se excluyen reportes `REJECTED`. Los valores se configuran en `app.related-reports` (`application.yml`).

Response — `200 OK`:

```json
{
  "reportId": "uuid",
  "embeddingModel": "bge-m3",
  "radiusMeters": 1000.0,
  "timeWindowHours": 72.0,
  "minSemanticSimilarity": 0.7,
  "relatedReports": [
    {
      "reportId": "uuid",
      "status": "AI_ANALYZED",
      "category": "FLOODING",
      "descriptionPreview": "Agua acumulada en la calle, entra a las casas…",
      "occurredAt": "2026-12-09T20:40:00Z",
      "distanceMeters": 350,
      "hoursApart": 2.0,
      "semanticSimilarity": 0.8731,
      "score": 0.8433
    }
  ]
}
```

- `404` si el reporte no existe.
- `503` si el reporte aún no tiene embedding y Ollama no está disponible.

Las sugerencias son para revisión humana: el sistema **no** fusiona, oculta ni elimina reportes.

## 6.2. Generar embeddings pendientes

`POST /api/v1/admin/reports/embeddings/backfill?limit=50`

Implementado. Genera embeddings para reportes que no los tienen (creados antes de esta funcionalidad o cuando Ollama estaba apagado). Máximo 200 por llamada.

```json
{
  "embeddingModel": "bge-m3",
  "processed": 2,
  "failed": 0,
  "remaining": 0
}
```

> El panel utiliza una clave compartida `X-Admin-Key`; no equivale a usuarios individuales ni a roles. No desplegar públicamente sin HTTPS y autenticación individual.

## 7. Revisar y validar una clasificación

`PATCH /api/v1/admin/reports/{reportId}/review`

Request:

```json
{
  "status": "VERIFIED",
  "category": "FLOODING",
  "priority": "HIGH",
  "publicMessage": "Se verificó la incidencia y fue derivada al área correspondiente.",
  "internalNote": "Coordinar validación de campo con el equipo operativo.",
  "reviewer": "Equipo de revisión"
}
```

`publicMessage` se expone como `publicNote` en el seguimiento. `internalNote` se guarda en `decision_notes` y solo está disponible mediante endpoints administrativos. Para `RESOLVED` y `REJECTED`, `publicMessage` es obligatorio.

La revisión humana prevalece sobre la sugerencia de IA. Debe registrarse el responsable y la fecha de revisión.

## 8. Actualizar estado

La actualización de estado se realiza actualmente mediante `PATCH /api/v1/admin/reports/{reportId}/review`, enviando `status`, `category`, `priority`, `publicMessage` e `internalNote`. El endpoint independiente `/status` queda pendiente.

## 9. Contrato interno del análisis de IA

Este contrato es entre el backend y el servicio de IA; no es un endpoint público.

Request:

```json
{
  "reportId": "uuid",
  "description": "El agua de la lluvia se está acumulando frente a varias viviendas.",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "occurredAt": "2026-12-09T17:30:00Z"
}
```

Response:

```json
{
  "reportId": "uuid",
  "suggestedCategory": "FLOODING",
  "suggestedPriority": "MEDIUM",
  "summary": "Posible acumulación de agua por lluvias.",
  "confidence": 0.86,
  "relatedReportIds": [],
  "model": "modelo-configurado",
  "analyzedAt": "2026-12-09T18:03:00Z"
}
```

`confidence` es una puntuación orientativa entregada por el modelo, no una probabilidad calibrada ni una medición oficial de riesgo. Si el modelo no puede clasificar con suficiente información, debe devolver una categoría conservadora como `OTHER` y explicar la incertidumbre.

## Códigos HTTP esperados

- `200`: consulta o actualización correcta.
- `201`: recurso creado.
- `400`: datos inválidos.
- `401`: falta autenticación.
- `403`: no autorizado.
- `404`: recurso no encontrado.
- `409`: conflicto de estado o duplicidad de una operación.
- `413`: archivo demasiado grande.
- `415`: tipo de archivo no admitido.
- `500`: error interno.

Los mensajes de error no deben incluir trazas, credenciales ni datos sensibles.
