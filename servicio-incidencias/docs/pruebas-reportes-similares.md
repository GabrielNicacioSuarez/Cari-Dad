# Pruebas — Reportes relacionados con BGE-M3

Fecha: 9 de diciembre de 2026 · Entorno: PC local (Windows, PowerShell 5.1, PostgreSQL + PostGIS, Ollama con `qwen3:4b` y `bge-m3`).

## Preparación

| Paso | Resultado |
|---|---|
| Migración `database/migrations/002_report_embeddings.sql` | Tabla `incident_report_embeddings` creada (0 filas) |
| `ollama list` | `bge-m3:latest` y `qwen3:4b` disponibles |
| `POST /api/embed` con `bge-m3` | Vector de 1024 dimensiones |
| `POST /api/v1/admin/reports/embeddings/backfill` | `200` · `processed: 3`, `failed: 0`, `remaining: 0` |

## Caso 1 — Misma inundación descrita con otras palabras

Reporte nuevo a ~190 m del reporte de prueba `54LH3MJBGD6S`:

> "Se acumulo bastante agua en la avenida por la lluvia, ya esta entrando a las casas y los carros no pueden pasar."

Respuesta de `POST /api/v1/reports`: `AI_ANALYZED`, `FLOODING`, prioridad `HIGH`, confianza 0.9, **`relatedReportsCount: 2`**.

`GET /api/v1/admin/reports/{id}/related`:

| Distancia | Horas | Similitud de texto | Puntuación | Categoría | Reporte |
|---|---|---|---|---|---|
| 188 m | 0.7 | 0.8292 | 0.8492 | FLOODING | "Las fuertes lluvias han provocado una inundacion en varias calles…" |
| 188 m | 1.0 | 0.8213 | 0.8438 | (sin clasificar) | "Se acumula agua de lluvia en una calle y dificulta el transito." |

El segundo es el reporte previo que quedó en `RECEIVED` sin clasificación de Qwen; se relacionó igual por el contenido del texto.

**Resultado: ✅ detecta el mismo incidente aunque cambien las palabras.**

## Caso 2 — Control: incidente distinto en el mismo lugar

> "Cayeron rocas y tierra del cerro sobre la trocha, hay un poste de luz inclinado."

A ~150 m de los anteriores. Qwen lo clasificó como `LANDSLIDE` y **`relatedReportsCount: 0`**.

**Resultado: ✅ la cercanía geográfica no basta; no mezcla incidentes de distinto tipo.**

## Conclusión

Los umbrales iniciales (`min-semantic-similarity: 0.70`, radio 1000 m, ventana 72 h, puntuación mínima 0.60) separan correctamente ambos casos. Se mantienen para la demo y se revisarán con más reportes de prueba.

## Observación corregida

Windows PowerShell 5.1 mostraba `acumulÃ³` en `aiSummary` porque la respuesta no declaraba `charset`. Los datos en la base estaban bien. Se agregó `Utf8ResponseConfig` para responder con `Content-Type: application/json;charset=UTF-8`.
