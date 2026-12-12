# Backend — Meteoro IA

API REST de reportes ciudadanos construida con Java 25 y Spring Boot 4.2.0.

## Requisitos

- JDK 25.
- Apache Maven 3.6.3 o superior.
- PostgreSQL con la extensión PostGIS disponible.
- Base de datos local llamada `meteoro_ia` (o ajustar `DB_URL`).

## Preparar la base de datos

1. En PostgreSQL, crea una base de datos llamada `meteoro_ia`.
2. Conéctate a esa base desde DBeaver.
3. Abre y ejecuta el archivo `database/schema.sql` del repositorio.
4. Configura `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y `ADMIN_API_KEY`. Si ya existía la base, aplica también las migraciones pendientes: `002_report_embeddings.sql`, `003_public_private_notes.sql` y `004_persistent_ai_jobs.sql`.

El backend utiliza `ddl-auto: validate`: valida que el esquema exista, pero no crea ni modifica automáticamente las tablas.

## Configurar variables en PowerShell

Ejecuta estos comandos en la misma ventana en la que iniciarás el backend. Sustituye el usuario y la contraseña por los de tu PostgreSQL local.

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/meteoro_ia"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "TU_CLAVE_LOCAL"
$env:ADMIN_API_KEY = "USA_UNA_CLAVE_LARGA_Y_UNICA"
```

No guardes tu contraseña en GitHub.

## Ejecutar

Desde esta carpeta:

```powershell
mvn spring-boot:run
```

La API iniciará en `http://localhost:8080`.

## Configurar Ollama

El backend se conecta al servicio local de Ollama mediante estas variables opcionales:

- `OLLAMA_BASE_URL`: por defecto `http://localhost:11434`.
- `OLLAMA_CHAT_MODEL`: por defecto `qwen3:4b`.
- `OLLAMA_EMBEDDING_MODEL`: por defecto `bge-m3`.
- `ADMIN_API_KEY`: clave compartida del panel `/panel`. Si está vacía, los endpoints administrativos responden `503` y quedan deshabilitados.
- `AI_QUEUE_POLL_MS`: intervalo de consulta de la cola de IA en milisegundos (por defecto `2000`).\n- `EVIDENCE_STORAGE_DIR`: carpeta absoluta para almacenar fotografías. Por defecto `~/meteoro-evidence`; debe estar fuera del repositorio y con permisos limitados al usuario del backend.
- `PUBLIC_REPORT_RATE_LIMIT_MAX`: solicitudes de creación permitidas por IP en cada ventana (por defecto `10`).
- `PUBLIC_REPORT_RATE_LIMIT_WINDOW_SECONDS`: duración de la ventana en segundos (por defecto `60`).

Antes de ejecutar el backend, inicia Ollama y verifica que el modelo exista:

```powershell
ollama list
Invoke-RestMethod http://localhost:11434/api/tags
```

Al registrar un reporte, el backend lo guarda y devuelve el código de seguimiento sin esperar a Ollama. El análisis de Qwen3 y la generación del embedding con BGE-M3 se ejecutan en segundo plano. Mientras se procesa, el estado permanece en `RECEIVED`; cuando Qwen devuelve una clasificación válida, se guardan categoría, prioridad orientativa, resumen, confianza reportada por el modelo y nombre del modelo, y el estado pasa a `AI_ANALYZED`.

La tarea se registra en `incident_ai_jobs` dentro de la misma transacción que el reporte. Un trabajador consulta la cola periódicamente y reclama cada trabajo mediante `FOR UPDATE SKIP LOCKED`, evitando que dos instancias procesen la misma fila. Los errores de Qwen3 o BGE-M3 programan hasta cinco intentos con espera exponencial (15, 30, 60, 120 y 240 segundos). Si un proceso cae mientras trabaja, otro trabajador puede recuperar el trabajo cuando su bloqueo supera diez minutos. Los trabajos que agotan los intentos quedan en estado `DEAD` para inspección y recuperación operativa.

## Endpoints implementados

### Registrar reporte

`POST /api/v1/reports`

Ejemplo:

```json
{
  "description": "Se está acumulando agua de lluvia frente a varias viviendas.",
  "occurredAt": "2026-12-09T18:00:00Z",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "addressReference": "Referencia de ejemplo en Trujillo"
}
```

Respuesta esperada: `201 Created` con `reportId`, `trackingCode`, `status` y `createdAt`.

### Consultar seguimiento público

`GET /api/v1/public/reports/{trackingCode}`

Devuelve el código, estado, categoría disponible y fechas. No expone descripción, ubicación precisa ni datos personales.

## Funcionalidades implementadas

- Registro y consulta pública del seguimiento por código.
- Clasificación orientativa con Qwen3.
- Embeddings con BGE-M3 y sugerencia de reportes relacionados por texto, distancia y tiempo.
- Panel administrativo para listar, revisar y actualizar el estado de los reportes.
- Mapa administrativo con hasta 500 marcadores por consulta y filtros por estado y categoría.
- Historial de cambios de estado.

La carga de fotografías está implementada: máximo 5 archivos por reporte, JPG/PNG, 5 MB por archivo y 20 megapíxeles. El backend valida el contenido real, elimina metadatos EXIF y guarda los archivos fuera de PostgreSQL y Git.

## Evidencias fotográficas

El ciudadano puede adjuntar fotografías mediante `POST /api/v1/reports/{reportId}/evidence` después de crear el reporte. Se aceptan hasta 5 JPG/PNG por reporte, de 5 MB y 20 megapíxeles como máximo. El backend normaliza las imágenes para eliminar metadatos EXIF y las guarda fuera del repositorio. `EVIDENCE_STORAGE_DIR` permite elegir una carpeta de datos; por defecto se usa `~/meteoro-evidence`.

Las fotografías solo se consultan mediante el endpoint protegido `/api/v1/admin/reports/{reportId}/evidence/{evidenceId}/content`. No se incluyen en el seguimiento público ni se exponen mediante una URL pública.

## Endpoints administrativos

Todos los endpoints `/api/v1/admin/**` requieren el encabezado `X-Admin-Key`. La clave se configura con `ADMIN_API_KEY` en el entorno del backend. El panel Angular en `/panel` realiza esta comprobación y mantiene la clave solo en `sessionStorage` durante la pestaña. El endpoint `GET /api/v1/admin/reports/map` devuelve únicamente metadatos de mapa y coordenadas para el panel autenticado; limita cada respuesta a 500 puntos y admite filtros `status` y `category`.

## Seguridad

El endpoint público de creación aplica un límite fijo en memoria de 10 solicitudes por IP cada 60 segundos (responde `429` y `Retry-After` cuando se supera). Es una defensa básica para el prototipo: en despliegues con varias instancias debe aplicarse también en el proxy/API gateway o mediante un almacén compartido. El filtro utiliza la IP de conexión (`remoteAddr`) y no confía directamente en `X-Forwarded-For`.

El panel sigue utilizando una clave compartida, no usuarios individuales, por lo que no permite atribuir de forma confiable cada acción a una persona. Antes de desplegar públicamente, añade HTTPS, autenticación individual con roles, protección anti-spam adicional, auditoría fiable y una política de privacidad/retención. No guardes secretos en Git.

Las revisiones separan `publicMessage` (visible al ciudadano) de `internalNote` (solo para el equipo). La consulta pública nunca devuelve `decisionNotes`.
