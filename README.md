# Cari-Dad

**Versión 4 · Proyecto académico sobre el fenómeno El Niño en el Perú**

Cari-Dad reúne guías de prevención, contactos de emergencia e información sobre cómo ayudar a las familias afectadas por las lluvias. También permite registrar una incidencia en un mapa y consultar su estado con un código. El equipo dispone de un panel de revisión separado de la web pública.

**Para la primera revisión, usa datos ficticios.** La demostración funciona sin cuentas de Google, PostgreSQL ni modelos de IA. No envía avisos a autoridades, no gestiona pagos y no sustituye a un servicio de emergencias.

## Resumen del proyecto (Desafío Legión · I Hackathon Cibertec Trujillo)

**Problema.** Cuando llegan las lluvias de El Niño Costero, las familias de Trujillo y La Libertad no encuentran en un solo lugar qué hacer, dónde pedir ayuda ni qué zonas evitar. La información oficial está dispersa y casi no se consulta sin buena conexión.

**Usuario objetivo.** Familias de zonas expuestas, adultos mayores y personas con conectividad limitada. La interfaz es responsive, de alto contraste y revisada con axe (0 problemas en 8 rutas).

**Solución.** Una sola aplicación web instalable (PWA) que funciona con poca conexión.

| Reto de las bases | Qué hace Cari-Dad | Ruta |
|---|---|---|
| 1. Información y alerta temprana | Avisos oficiales de SENAMHI y seguimiento de ENFEN con fecha de consulta; alertas por aumento de reportes en una zona; clima y sensación térmica. | `/prevencion/avisos`, `/clima`, `/comunidad` |
| 2. Asistente de IA ciudadano | Asistente Solare (voz y navegación guiada) y la IA de Comunidad (categoría, resumen, consejo, moderación). | `/asistente`, `/comunidad` |
| 3. Prevención y consejos | Preparación familiar, mochila de emergencia, contactos y tarjeta SOS sin conexión. | `/prevencion/*`, `/contactos` |
| 4. Salud | Directorio de hospitales de Trujillo y prevención del dengue con datos del CDC Perú. Incluye avisos de que no reemplaza la atención médica. **Pendiente:** buscador de medicinas y precios (DIGEMID). | `/prevencion/salud` |
| 5. Mapa de riesgos y evacuación | Planos oficiales de inundación y evacuación; mapa de ayuda cercana, zonas a evitar reportadas por la comunidad y rutas a pie. **Pendiente:** lista oficial de albergues (se mostrará solo con fuente). | `/prevencion/mapas`, `/prevencion/evacuacion` |
| 6. Comunidad y reporte ciudadano | Foro con mapa geolocalizado, filtros, búsqueda, moderación y administración; reportes con fotos y seguimiento; donaciones con enlaces a las organizaciones. | `/comunidad`, `/reportes`, `/donaciones` |

**Uso de IA (declaración).** Qwen3 y bge-m3 con Ollama local (Comunidad y reportes), un flujo n8n para el asistente Solare, Open-Meteo para el clima, imágenes ilustrativas marcadas como generadas con IA, y código escrito con apoyo de Claude. Detalle y límites en `/transparencia#uso-ia`. La IA no reemplaza fuentes oficiales ni indicación médica.

**Fuentes.** SENAMHI, ENFEN, INDECI y CENEPRED (SIGRID), MINSA y CDC Perú, ANA, Open-Meteo y OpenStreetMap. El registro con fechas está en [docs/FUENTES.md](docs/FUENTES.md).

**Plan de implementación.** (1) Piloto en Trujillo con la municipalidad y Defensa Civil para validar contactos y albergues. (2) Conectar SIGRID y los planos de CENEPRED como capas. (3) Alertas por mensaje a suscriptores. (4) Extender a otras provincias de La Libertad y Piura.

## Cómo ejecutarlo con IA y base de datos

La demo funciona sin nada de esto. Para el modo completo:

```powershell
$env:DB_PASSWORD = Read-Host 'Clave de PostgreSQL'   # escribe la clave en el prompt
$env:OLLAMA_URL = 'http://localhost:11434'
$env:OLLAMA_MODEL = 'qwen3:1.7b'                      # rápido; usa qwen3:4b si tu equipo lo permite
ollama pull qwen3:1.7b
.\INICIAR-CARIDAD.ps1
```

| Variable | Para qué sirve | Valor por defecto |
|---|---|---|
| `OLLAMA_URL` | Activa la IA de Comunidad. Sin ella se usan reglas automáticas. | vacío |
| `OLLAMA_MODEL` | Modelo de Comunidad. | `qwen3:1.7b` |
| `OLLAMA_CHAT_MODEL` | Modelo de reportes de incidencias. | `qwen3:4b` |
| `DB_PASSWORD` | Clave de PostgreSQL. Nunca la guardes en el repositorio. | sin valor |

**Sin conexión.** Al abrir la aplicación una vez con internet, el navegador guarda las páginas, las guías y los últimos datos públicos. Puedes instalarla desde el menú del navegador («Instalar Cari-Dad»).

## Elige cómo revisar el proyecto

| Si quieres… | Necesitas | Abre en el navegador |
|---|---|---|
| Probar la página sin compilar | El archivo separado `Cari-Dad-demo-v4.zip` y Java 21 o superior | [Demo en el puerto 3014](http://127.0.0.1:3014/) |
| Revisar y modificar el código | Este repositorio, VS Code, Node.js 24.15 o posterior de la rama 24 con npm y JDK 25 | [Proyecto en el puerto 3000](http://localhost:3000/) |

Los enlaces locales funcionan después de iniciar la aplicación en tu propia computadora. Las instrucciones siguientes están pensadas para Windows.

## Opción 1 · Probar la demo

1. Descarga `Cari-Dad-demo-v4.zip` si el equipo lo compartió por separado o lo adjuntó en **Releases**. El ZIP del código fuente es distinto.
2. Extrae la carpeta completa. Mantén `Cari-Dad.jar` y `ABRIR-CARI-DAD.cmd` juntos.
3. Ejecuta `ABRIR-CARI-DAD.cmd`. Espera a que aparezca `Tomcat started` y deja la terminal abierta.
4. Entra en [http://127.0.0.1:3014/](http://127.0.0.1:3014/). Para detener la demo, pulsa **Ctrl+C** en la terminal.

Si solo tienes el repositorio, sigue la opción 2. También inicia la aplicación con datos de prueba.

## Opción 2 · Abrir el código en Visual Studio Code

1. Clona el repositorio o elige **Code → Download ZIP** y extrae el contenido en una ruta corta, por ejemplo `C:\Proyectos\Cari-Dad`.
2. En VS Code, selecciona **Archivo → Abrir carpeta**. Elige la carpeta que contiene `INICIAR-CARIDAD.ps1`, `frontend-angular` y `backend-spring`.
3. En **Terminal → Nueva terminal**, selecciona PowerShell. Comprueba las instalaciones con estos comandos.

```powershell
node --version
npm.cmd --version
java --version
javac --version
```

4. Desde esa misma carpeta, inicia el proyecto.

```powershell
.\INICIAR-CARIDAD.ps1
```

5. Espera a que aparezca `Tomcat started` y abre [http://localhost:3000/](http://localhost:3000/). La primera ejecución necesita internet para descargar las dependencias de Angular y Maven. Para detener la aplicación pulsa **Ctrl+C**.

**Para editar el diseño**, mantén la primera terminal abierta. Abre otra en la raíz del proyecto y ejecuta lo siguiente.

```powershell
cd frontend-angular
npm.cmd start
```

Abre [http://localhost:4200/](http://localhost:4200/) para ver los cambios de Angular mientras editas. Las consultas de esta vista se dirigen al servidor del puerto 3000. Live Server por sí solo no ejecuta el proyecto.

## Recorrido de prueba en una sola pestaña

Usa las rutas de la tabla después de la dirección base elegida. Por ejemplo, abre [Reportes en la demo](http://127.0.0.1:3014/reportes) o [Reportes desde el código](http://localhost:3000/reportes). Mantén el mismo puerto y la misma pestaña durante el recorrido.

| Paso | Ruta | Resultado esperado |
|---|---|---|
| 1. Registrar | `/reportes` | Escribe un ejemplo de al menos 10 caracteres, marca un punto del mapa y pulsa **Simular reporte**. Guarda el código de 12 caracteres. |
| 2. Consultar | `/seguimiento` | Introduce tu código. Si prefieres un ejemplo ya creado, usa `PRUE BA23 4567`. |
| 3. Revisar | `/gestion?demo=1` | Entra en **Abrir incidencias con mapa** y busca el caso por su código. También puedes ir directamente a `/gestion/incidencias`. |
| 4. Actualizar | `/gestion/incidencias` | Escribe un mensaje público y una nota interna diferentes. Pulsa **Tomar en revisión**. |
| 5. Verificar | `/seguimiento` | El estado debe cambiar a **En revisión**. Debe aparecer el mensaje público y permanecer oculta la nota interna. |

En la simulación, los casos con mapa se conservan en la pestaña. Las fotos solo se previsualizan. El formulario básico de `/reportes/basico` tiene su propia bandeja y no genera el código de seguimiento del mapa.

## Otros módulos

- **Prevención** (`/prevencion`). Preparación familiar, mochila, avisos, mapas y dengue. La demo incluye avisos guardados, planos históricos y estadísticas simuladas.
- **Donaciones y ayuda regional** (`/donaciones` y `/actualidad`). Enlaces a organizaciones, códigos QR, calculadora ilustrativa y noticias con sus fuentes.
- **Contactos** (`/contactos`). Líneas nacionales, mapa piloto de Trujillo y tarjeta SOS. Los datos locales pendientes de confirmación son ejemplos.
- **Comunidad** (`/comunidad`). Foro con mapa, categorías, filtros por tipo y fecha, búsqueda por palabras equivalentes, alertas por aumento de reportes y moderación asistida por IA.
- **Clima** (`/clima`). Temperatura y sensación térmica de Open-Meteo con un consejo según el clima.
- **Evacuación y ayuda** (`/prevencion/evacuacion`). Puntos de ayuda cercanos, zonas a evitar y ruta a pie.
- **Asistente Solare** (`/asistente` y botón flotante). Chatbot con voz y navegación guiada. Detalle en [READMECHAT.md](READMECHAT.md).

## Dónde trabaja cada integrante

| Área | Archivos principales |
|---|---|
| Diseño y navegación | `frontend-angular/src/caridad.css`, `frontend-angular/src/app/app.html` y `frontend-angular/src/app/features/home/` |
| Administración | `frontend-angular/src/app/features/admin/` y las clases `Gestion*.java` en `backend-spring/` |
| Prevención | `frontend-angular/src/app/pages/`, `frontend-angular/src/app/pages.ts` y `backend-spring/` |
| Donaciones y contactos | `frontend-angular/src/app/features/donations/` y `frontend-angular/src/app/features/contacts/` |
| Reportes, seguimiento e IA | `frontend-angular/src/app/incidencias/`, `frontend-angular/src/incidencias.css` y `servicio-incidencias/` |
| Chatbot | `frontend-angular/src/app/features/assistant/` |

## Servicios reales y trabajo en equipo

El acceso real por Google y el almacenamiento en PostgreSQL requieren configuración. El módulo avanzado añade PostGIS y Ollama para clasificar incidencias y buscar casos similares. Estas conexiones todavía requieren una prueba conjunta con servicios reales.

- [Configurar administración, cuentas y permisos](docs/ADMINISTRACION.md)
- [Configurar reportes, fotografías, PostGIS y Ollama](docs/INCIDENCIAS.md)
- [Consultar las fuentes del proyecto](docs/FUENTES.md)

Antes de modificar un módulo, crea una rama y acuerda con el equipo qué archivos tocarás. Para comunicar un fallo, indica la ruta, los pasos, qué esperabas y qué ocurrió. Evita compartir contraseñas, archivos `.env`, fotografías personales o ubicaciones reales en el repositorio, los reportes de errores y las capturas.

