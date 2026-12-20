# Cari-Dad

Cari-Dad es una aplicación web de prevención y respuesta comunitaria ante el fenómeno El Niño en el Perú, desarrollada para el Desafío Legión de Cibertec Trujillo. Reúne orientación familiar, avisos oficiales, alertas de emergencia por distrito, información de salud, contactos y reportes ciudadanos. La cobertura se indica en cada módulo según su fuente y nivel de detalle territorial.

## Ejecutar en Windows

Necesitas Git para clonar el repositorio, PowerShell, un JDK 25 o compatible superior y Node.js con npm. El iniciador acepta Node 22 desde 22.22.3, Node 24 desde 24.15 o Node 26.x. Maven se ejecuta mediante el wrapper incluido. La primera compilación necesita conexión para descargar dependencias.

Si ya tienes el repositorio, abre en VS Code la carpeta que contiene `INICIAR-CARIDAD.ps1` y usa una terminal PowerShell en esa raíz.

```powershell
git clone https://github.com/diego816-sub/Cari-Dad.git
cd Cari-Dad
```

### Modo visual

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-CARIDAD.ps1
```

El script instala las dependencias de Angular cuando corresponde, compila la interfaz, la empaqueta con Spring Boot y levanta ambos en el mismo puerto. Cuando aparezca `Tomcat started`, abre [Cari-Dad](http://localhost:3000/). Este modo usa el catálogo incluido en el repositorio y funciona sin PostgreSQL ni credenciales de Google.

- [Alertas de demostración](http://localhost:3000/alertas?demo=1) muestra tres casos ficticios y permite probar los filtros por territorio, fenómeno, fase y nivel de riesgo.
- [Gestión de demostración](http://localhost:3000/gestion?demo=1) muestra los flujos simulados disponibles en localhost con la autenticación real desactivada. Los datos de la simulación se conservan en el navegador.
- [Reportes de demostración](http://localhost:3000/reportes) permite generar un código y consultarlo en [Seguimiento](http://localhost:3000/seguimiento) desde la misma pestaña. Las fotos se previsualizan.

Si el puerto 3000 está ocupado, agrega `-WebPort 3001` al comando y usa el puerto elegido en los enlaces. Pulsa **Ctrl+C** para detener el servidor web.

La pantalla **Prevención → Avisos oficiales** incluye una copia de los avisos de SENAMHI y de los tres comunicados de ENFEN, con la fecha de cada consulta. La demo calcula la vigencia de los avisos a partir de las fechas de cada ficha.

Para renovar esa copia, mantén abierta una instancia con PostgreSQL y espera a que ambas consultas oficiales terminen correctamente. Desde otra terminal en la raíz, ejecuta el siguiente comando con el puerto de esa instancia. Después reinicia la demo con el iniciador para empaquetar el archivo actualizado.

```powershell
powershell -ExecutionPolicy Bypass -File .\EXPORTAR-AVISOS-DEMO.ps1 -Puerto 3022
```

### Modo con PostgreSQL local

Instala PostgreSQL 18 o 19 en la ruta estándar de Windows. Ejecuta este comando desde la raíz.

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-CARIDAD.ps1 -ConBaseDeDatos
```

Este modo usa la base `prevencion` en `127.0.0.1:55433`, guarda los archivos en `.runtime/pgdata` y reutiliza la base en los siguientes arranques. El script habilita la consulta automática de avisos de SENAMHI y comunicados de ENFEN. La autenticación local de esta instancia está pensada para desarrollo. Para detener PostgreSQL después de cerrar el servidor web, ejecuta `powershell -ExecutionPolicy Bypass -File .\DETENER-DEMO.ps1`.

#### Consultar la base en pgAdmin 4

1. Inicia Cari-Dad con `-ConBaseDeDatos` si la instancia local aún está detenida. Abre **pgAdmin 4** desde el menú Inicio de Windows.
2. En el panel izquierdo **Object Explorer**, haz clic derecho en **Servers** y elige **Register → Server…**. En **General → Name**, escribe `Cari-Dad local`. Si ese nombre ya aparece debajo de **Servers**, puedes usar la conexión registrada.
3. Abre la pestaña **Connection**, completa los campos y pulsa **Save**.

| Campo en pgAdmin | Valor para la instancia local |
| --- | --- |
| Host name/address | `127.0.0.1` |
| Port | `55433`, o el valor de `-DatabasePort` si se indicó otro |
| Maintenance database | `prevencion` |
| Username | `postgres` |
| Password | En blanco para la instancia creada por el iniciador local |

4. En **Object Explorer**, expande **Cari-Dad local → Databases → prevencion → Schemas → public → Tables**.
5. Haz clic derecho en una tabla, por ejemplo `contenido`, y selecciona **View/Edit Data → First 100 Rows**. Busca las filas en **Data Output**, debajo del editor. Si faltan tablas después del primer arranque, haz clic derecho en **Tables → Refresh**.

Para ver los títulos de las fichas sin abrir el JSON completo, abre **Query Tool** sobre la base `prevencion` y ejecuta esta consulta de lectura con **F5**.

```sql
SELECT tipo, id, datos->>'title' AS titulo
FROM public.contenido
ORDER BY tipo, id
LIMIT 30;
```

### Gestión con Google y persistencia

Para editar contenido y publicar alertas desde el panel, compila primero la aplicación con el iniciador y detén el servidor web. Prepara una base PostgreSQL dedicada con autenticación por contraseña y configura un cliente web de Google OAuth. Registra como URI de redirección `http://localhost:3000/login/oauth2/code/google` para la configuración local predeterminada.

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-GESTION.ps1
```

El script pide los datos de Google, los correos autorizados y la conexión a PostgreSQL si no están definidos como variables de entorno. Usa `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CARIDAD_ADMINS`, `DB_URL`, `DB_USERNAME` y `DB_PASSWORD`. Abre [Gestión](http://localhost:3000/gestion) con el mismo host y puerto configurados en Google. El rol de administrador requiere un correo verificado y autorizado. Este iniciador desactiva la sincronización de SENAMHI. La consulta de ENFEN se ejecuta si la base está disponible.

## Módulos y rutas

| Ruta | Funcionalidad |
| --- | --- |
| `/prevencion/preparacion` | Orientación ante El Niño, guías de preparación y plan familiar. |
| `/prevencion/mochila` | Lista de artículos, recomendaciones y progreso de la mochila de emergencia. |
| `/prevencion/avisos` | Hasta seis avisos vigentes o próximos de SENAMHI según el departamento o la provincia elegida, con vigencia y enlace oficial. Incluye el último comunicado de ENFEN recuperado, con su fecha y fuente. |
| `/prevencion/mapas` | Mapas y planos históricos de inundación y evacuación, con su fecha, ámbito y enlace al documento. La cobertura documental se concentra en Trujillo y el sector San Idelfonso. |
| `/prevencion/evacuacion` | Mapa referencial de puntos de ayuda, zonas a evitar reportadas en Comunidad y rutas a pie. |
| `/prevencion/salud` | Orientación para pedir atención y prevenir el dengue. El mapa y la tabla muestran los cortes oficiales incluidos del CDC Perú, con su periodo, fuente y cobertura. |
| `/alertas` | Alertas publicadas por el equipo para un distrito y sector específicos. Incluye qué hacer, vigencia, prioridad por nivel de riesgo y selección manual o mediante ubicación. |
| `/contactos` | Directorio de emergencia y salud con búsqueda, mapa y orden por cercanía. Incluye tarjeta SOS, con cuenta ciudadana opcional para guardar tarjetas. |
| `/comunidad` y `/clima` | Reportes y conversación comunitaria, avisos por concentración de reportes y consulta meteorológica de Open-Meteo. |
| `/reportes`, `/seguimiento` y `/reportes/basico` | Reporte con mapa y código de seguimiento. El formulario básico usa una bandeja independiente. |
| `/donaciones` y `/actualidad` | Enlaces de ayuda y publicaciones regionales con fuentes. Las donaciones se gestionan en los canales de las organizaciones enlazadas. |
| `/asistente` y `/transparencia` | Asistente Solare con voz y navegación guiada cuando su integración n8n está disponible. Transparencia documenta el uso de IA y las fuentes. |
| `/gestion`, `/gestion/prevencion`, `/gestion/alertas-emergencia` y `/gestion/incidencias` | Panel de revisión, edición de fichas de Prevención, publicación y cierre de alertas distritales y revisión de incidencias, según el modo y los permisos. |

El portal de **Avisos oficiales** consulta fuentes institucionales. **Alertas** muestra incidentes inminentes o en curso publicados desde Gestión. El servidor devuelve las alertas vigentes del ámbito seleccionado y la vista consulta el listado cada 30 segundos. La selección por GPS identifica el distrito en el navegador y usa su UBIGEO para consultar las alertas. Los ejemplos de `/alertas?demo=1` son ficticios y se generan en la interfaz.

El corte acumulado de **dengue** incluido para 2026 llega a la semana epidemiológica 48, con fecha de corte del 5 de diciembre de 2026 y fecha de actualización del 11 de diciembre. Incluye totales departamentales a nivel nacional y un desglose provincial y distrital parcial en La Libertad y Piura. La interfaz distingue los cero casos de la ausencia de datos y muestra el periodo del corte elegido.

## Arquitectura y datos

| Directorio | Responsabilidad |
| --- | --- |
| `frontend-angular/` | Angular 22.3, TypeScript 6, Leaflet y la caché de la aplicación instalable. |
| `backend-spring/` | Servicios REST en Spring Boot 4.2 y Java 25, autorización y tareas de sincronización. |
| `database/` y `data/` | Esquemas SQL y catálogo inicial con fuentes, UBIGEO, cortes y geometrías. |
| `servicio-incidencias/` | Servicio opcional de reportes avanzados con PostgreSQL, PostGIS y análisis local mediante Ollama. |
| `docs/` y `tests/fixtures/` | Documentación técnica, evidencias y datos de prueba. |

### Persistencia

- **Servicios separados.** Las incidencias avanzadas se guardan en su propia base PostGIS si el servicio está configurado. La base principal y la clave privada de enlace se configuran por separado.
- **Navegador.** Los acuerdos del plan familiar, el progreso de la mochila y la zona guardada para Alertas se conservan en el almacenamiento del navegador. La caché de la PWA permite abrir guías y mochila tras una primera carga. Los mapas dependen de los recursos descargados. Las sesiones, las operaciones de Gestión y el listado de alertas activas requieren conexión.
- **Cuentas.** El panel usa Google OAuth. Contactos usa registro e inicio de sesión por correo y contraseña, con hash BCrypt en la base. La sesión ciudadana se mantiene mediante una cookie HTTP-only.

### Tablas de la base principal

Estas son las tablas de la aplicación en el esquema `public` de `prevencion`. Los registros disponibles dependen del catálogo cargado y del uso de cada apartado.

| Tabla | Módulo y apartado | Qué guarda |
| --- | --- | --- |
| `contenido` | Prevención → Preparación familiar, Mochila y catálogo editorial | Fichas por tipo e identificador. Incluye contexto, guías, definición del plan familiar y artículos de mochila, además de las fichas del catálogo inicial de avisos, planos, salud y cortes. |
| `fuente` | Prevención → Referencias de las fichas | Entidad, título, enlace, periodo y fecha de revisión de las fuentes asociadas al catálogo. |
| `distrito` | Prevención y Alertas → Filtros territoriales | Código UBIGEO, departamento, provincia y nombre de cada distrito del catálogo. |
| `aviso` | Prevención → Avisos oficiales → SENAMHI | Avisos sincronizados, referencias históricas y fichas manuales del apartado. Incluye emisor, vigencia, ámbito y fuente en `datos`. |
| `aviso_distrito` | Prevención → Avisos oficiales → Relación territorial | Relación disponible entre un aviso y un distrito. La sincronización y el filtro actuales consultan el ámbito en `aviso.datos`, por lo que esta tabla puede estar vacía. |
| `sincronizacion` | Prevención → Avisos oficiales → SENAMHI y ENFEN | Estado y última consulta exitosa por fuente. El registro `enfen` incluye el último comunicado recuperado correctamente. |
| `cuarentena_aviso` | Prevención → Avisos oficiales → Diagnóstico de SENAMHI | Motivo, fecha e información técnica de fallos en la consulta al canal de SENAMHI. |
| `capa_mapa` | Prevención → Mapas y planos → Inundación y Evacuación | Fichas de estudios y planos, con tipo, ámbito, fecha y enlace oficial. |
| `capa_distrito` | Prevención → Mapas y planos → Cobertura distrital | Relación entre cada plano y los distritos identificados explícitamente por UBIGEO en su ámbito. |
| `corte_dengue` | Prevención → Salud → Mapa y tabla de dengue → Selector de corte | Metadatos del corte, fuente, año, semana, fecha, cobertura y totales agregados cuando están disponibles. |
| `dengue_semanal` | Prevención → Salud → Mapa y tabla de dengue → Detalle distrital | Casos por distrito, corte, año y semana epidemiológica. Incluye el motivo cuando el valor está ausente. |
| `prevencion_edicion` | Gestión → Prevención → Editor de fichas | Identificador, tipo, revisión, editor y fecha de las fichas editadas. El contenido se guarda en el catálogo y, según el tipo, en la tabla del apartado. |
| `cd_emergency_alerts` | Alertas → Alertas distritales y Gestión → Alertas de emergencia | Distrito, sector, fenómeno, fase, riesgo, instrucciones de qué hacer, vencimiento, cierre y datos de edición de cada alerta. |
| `cd_editors` | Gestión → Equipo | Correos autorizados para el rol de editor. |
| `cd_items` | Gestión → Bandejas de contenidos y Reportes → Formulario básico | Ítems por sección, como noticias y donaciones, y envíos del formulario básico. Guarda título, región, descripción, fuente, estado y revisión. |
| `cd_history` | Gestión → Historial | Acción administrativa registrada, cuenta que la realizó y fecha. |
| `cd_posts` | Comunidad → Publicaciones y mapa de reportes | Publicación, categoría, alias, ubicación aproximada, fecha, estado y señales de moderación. |
| `cd_replies` | Comunidad → Respuestas a publicaciones | Texto, alias, fecha, estado y señales de moderación de cada respuesta, asociada a su publicación. |
| `cd_contacts` | Contactos → Directorio y mapa | Fichas de contacto con categoría, teléfono, dirección, territorio y coordenadas cuando existen. |
| `cd_users` | Contactos → Registro e inicio de sesión ciudadano | Datos de cuenta y hash de la contraseña. |
| `cd_sos_cards` | Contactos → Mis tarjetas SOS | Tarjetas SOS que la persona guarda vinculadas a su cuenta ciudadana. |

[Esquema de Prevención y Alertas](database/001_initial.sql) · [Esquema de Gestión y Comunidad](database/002_gestion_comunidad.sql) · [Esquema de Ciudadanía y Contactos](database/003_ciudadanos_contactos.sql)

### Tablas de la base del servicio de incidencias

El flujo avanzado de `/reportes`, `/seguimiento` y `/gestion/incidencias` usa la base PostgreSQL con PostGIS del servicio opcional. El nombre predeterminado es `meteoro_ia`.

| Tabla | Apartado | Qué guarda |
| --- | --- | --- |
| `incident_reports` | Reporte con mapa, Seguimiento y Gestión → Incidencias | Descripción, ubicación, código de seguimiento, categorías, prioridad, estado, mensaje público y datos de revisión. |
| `incident_evidence` | Reporte con mapa → Fotos adjuntas | Identificador del reporte, nombre y tipo del archivo, fecha y referencia al archivo en almacenamiento. |
| `incident_ai_analyses` | Gestión → Incidencias → Análisis asistido | Modelo, categoría y prioridad sugeridas, resumen, confianza y referencias a reportes relacionados. |
| `incident_status_history` | Gestión → Incidencias → Historial de estados | Transiciones, notas, responsable y fecha de cada cambio de estado. |
| `incident_report_embeddings` | Gestión → Incidencias → Búsqueda de reportes similares | Vectores semánticos de los reportes, modelo y número de dimensiones. |
| `incident_ai_jobs` | Procesamiento de incidencias → Cola de análisis | Trabajo asociado a cada reporte, estado, intentos, fechas de ejecución y último error. |

### API principal

| Ruta | Uso |
| --- | --- |
| `GET /api/health` | Estado del backend y modo de datos activo. |
| `GET /api/territorios`, `/api/avisos`, `/api/enfen`, `/api/mapas`, `/api/cortes` y `/api/dengue` | Catálogo territorial, fuentes oficiales, planos y cortes. Los endpoints de Prevención también están bajo `/api/v1/prevencion`. |
| `GET /api/alertas-emergencia?ubigeo=1301` | Alertas vigentes por departamento, provincia o distrito. El filtro admite UBIGEO de 2, 4 o 6 dígitos. |
| `/api/gestion/prevencion` y `/api/gestion/alertas-emergencia` | Escritura y revisión de fichas y alertas con autorización administrativa. |
| `/api/ciudadano` | Registro, sesión y tarjetas SOS de la cuenta. |

### Integraciones opcionales

Para conectar el servicio de incidencias, prepara una segunda base con PostGIS y aplica su [esquema](servicio-incidencias/database/schema.sql) y la [migración de la cola de análisis](servicio-incidencias/database/migrations/004_persistent_ai_jobs.sql) al configurar la base por primera vez. Inicia `INICIAR-INCIDENCIAS.ps1` en una terminal y `INICIAR-GESTION.ps1 -ConIncidencias` en otra. Ambos procesos necesitan la misma `INCIDENCIAS_KEY`. El puerto predeterminado del servicio es 8080.

Para Comunidad, `OLLAMA_URL` habilita el análisis local y `OLLAMA_MODEL` selecciona el modelo, con `qwen3:1.7b` por defecto. En ausencia de Ollama se aplican reglas automáticas. El asistente Solare usa un flujo n8n independiente.

## Desarrollo y pruebas

Para editar Angular con recarga automática, arranca el backend en el puerto 3000 y ejecuta `npm.cmd --prefix frontend-angular start` en otra terminal desde la raíz. Abre [Angular en el puerto 4200](http://localhost:4200/). El [proxy de desarrollo](frontend-angular/proxy.conf.json) envía `/api` al puerto 3000. Para probar las rutas de Google OAuth y la PWA compilada, usa el puerto de Spring Boot.

Ejecuta las pruebas del frontend y del backend desde la raíz. Si aún faltan dependencias de Angular, ejecuta primero `npm.cmd --prefix frontend-angular ci`.

```powershell
npm.cmd --prefix frontend-angular test
Push-Location backend-spring
.\mvnw.cmd -B -ntp test
Pop-Location
```

Las pruebas Java que requieren PostgreSQL se habilitan con `M2_TEST_DB_URL`. Usa una base de pruebas separada, ya que estas pruebas crean tablas y modifican registros. Para configurar manualmente el backend, usa las variables de [.env.example](.env.example) como referencia.

- [Administración, cuentas y permisos](docs/ADMINISTRACION.md)
- [Servicio de incidencias, PostGIS y Ollama](docs/INCIDENCIAS.md)
- [Fuentes y cobertura](docs/FUENTES.md)
- [Integración de Solare con n8n](READMECHAT.md)
- [Pruebas y evidencias](docs/PRUEBAS.md)
