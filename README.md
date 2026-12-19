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

### Modo con PostgreSQL local

Instala PostgreSQL 18 o 19 en la ruta estándar de Windows. Ejecuta este comando desde la raíz.

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-CARIDAD.ps1 -ConBaseDeDatos
```

Este modo usa la base `prevencion` en `127.0.0.1:55433`, guarda los archivos en `.runtime/pgdata` y reutiliza la base en los siguientes arranques. El script habilita la consulta automática de avisos de SENAMHI y comunicados de ENFEN. La autenticación local de esta instancia está pensada para desarrollo. Para detener PostgreSQL después de cerrar el servidor web, ejecuta `powershell -ExecutionPolicy Bypass -File .\DETENER-DEMO.ps1`.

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

- **PostgreSQL de Cari-Dad.** Guarda catálogos, avisos de SENAMHI, el comunicado recuperado de ENFEN y estados de sincronización, cortes de dengue, fichas editadas, alertas de emergencia, publicaciones y reportes básicos de Gestión, Comunidad, directorio, cuentas ciudadanas y tarjetas SOS guardadas con cuenta. Consulta los esquemas [Prevención y Alertas](database/001_initial.sql), [Gestión y Comunidad](database/002_gestion_comunidad.sql) y [Ciudadanía y Contactos](database/003_ciudadanos_contactos.sql).
- **Servicios separados.** Las incidencias avanzadas se guardan en su propia base PostGIS si el servicio está configurado. La base principal y la clave privada de enlace se configuran por separado.
- **Navegador.** Los acuerdos del plan familiar, el progreso de la mochila y la zona guardada para Alertas se conservan en el almacenamiento del navegador. La caché de la PWA permite abrir guías y mochila tras una primera carga. Los mapas dependen de los recursos descargados. Las sesiones, las operaciones de Gestión y el listado de alertas activas requieren conexión.
- **Cuentas.** El panel usa Google OAuth. Contactos usa registro e inicio de sesión por correo y contraseña, con hash BCrypt en la base. La sesión ciudadana se mantiene mediante una cookie HTTP-only.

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
