# Prevención e información ante el Fenómeno El Niño

Módulo 2 independiente para familias del Perú, con piloto en Trujillo. **Versión 2.0: Angular 22.3 + TypeScript, Java/Spring Boot 4.2, PostgreSQL y Leaflet.**

La interfaz sigue el sistema visual de Meteoro IA: Atkinson Hyperlegible, azul cívico, botones amarillos, tarjetas y modo claro/oscuro. Se conservan las cinco secciones y los datos del módulo de Prevención. Los trabajos siguen separados: esta aplicación no incorpora el formulario, la API, la IA ni la base de reportes de Gabriel.

## Abrir en Visual Studio Code y ejecutar (Windows)

### 1. Requisitos

- [Visual Studio Code](https://code.visualstudio.com/).
- [Git para Windows](https://git-scm.com/downloads/win), si vas a clonar o actualizar.
- [Node.js](https://nodejs.org/): **22.22.3 o superior de la rama 22, 24.15+ o 26.x**, compatible con Angular 22. Probado con 24.19.
- **JDK 25**, como objetivo de compilación del módulo de Gabriel; también puede compilarse y ejecutarse con un JDK superior compatible. Esta computadora se verificó con **OpenJDK 26.0.2.1**, compilando para Java 25. Necesitas un JDK que incluya `javac`, no solo un JRE. [Descarga de JDK](https://jdk.java.net/archive/).
- [PostgreSQL 18 o 19](https://www.postgresql.org/download/windows/), en su ruta habitual.

**Maven no requiere instalación separada:** se incluye Maven Wrapper, que descarga Maven 3.9.16 al usarlo por primera vez. La primera instalación necesita internet. Node se utiliza para construir Angular; la API que se ejecuta es Java/Spring Boot.

El script detecta `JAVA_HOME`, Java en PATH y los JDK de `.jdks`, Java, Eclipse Adoptium y Microsoft. Si no encuentra el JDK, puedes configurarlo en la terminal antes de iniciar:

```powershell
$env:JAVA_HOME = 'C:\ruta\de\tu\jdk-25'
```

### 2. Clonar y abrir el proyecto

En VS Code:

1. Presiona **Ctrl + Shift + P**.
2. Ejecuta **Git: Clone / Git: Clonar**.
3. Pega `https://github.com/thifanyLis/prevencion-peru-angular-spring.git`.
4. Elige una carpeta, por ejemplo Documentos, y pulsa **Abrir** cuando termine.

También puedes clonar desde PowerShell:

```powershell
git clone https://github.com/thifanyLis/prevencion-peru-angular-spring.git
cd prevencion-peru-angular-spring
code .
```

Si `code` no está disponible, usa **Archivo → Abrir carpeta** en VS Code. La carpeta correcta contiene `INICIAR-DEMO.ps1`, `frontend-angular` y `backend-spring`.

**Repositorio de esta versión:** [prevencion-peru-angular-spring](https://github.com/thifanyLis/prevencion-peru-angular-spring). Contiene la versión Angular/Spring Boot. El repositorio anterior `prevencion-peru` conserva la versión React/Express. Si ya tienes esta versión en tu computadora, continúa usando tu carpeta local; no necesitas volver a clonar.

### 3. Iniciar la aplicación

En **Terminal → Nueva terminal**, selecciona PowerShell y ejecuta desde la carpeta raíz:

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-DEMO.ps1
```

El script detecta Java, instala las dependencias de Angular cuando cambió su lockfile, prepara la base local, compila Angular, empaqueta Spring Boot e inicia Tomcat. Las tablas y los datos del piloto se cargan idempotentemente desde Java al arrancar. Espera el mensaje de Tomcat indicando que inició en el puerto 3000 y abre:

**http://localhost:3000/prevencion**

Mantén la terminal abierta. Pulsa **Explorar el piloto de Trujillo** para recorrer la demostración. La primera ejecución puede tardar varios minutos por las descargas.

Para usar puertos alternativos:

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-DEMO.ps1 -DatabasePort 55434 -WebPort 3001
```

En ese caso abre `http://localhost:3001/prevencion`. Si la base ya está ejecutándose en otro puerto, el script indica cuál es. Conserva ese puerto o detén primero la base antes de cambiarlo.

### 4. Detener y volver a iniciar

Presiona **Ctrl + C** en la terminal de la aplicación. Después puedes detener la base local:

```powershell
powershell -ExecutionPolicy Bypass -File .\DETENER-DEMO.ps1
```

Para usarla otro día, repite el comando de inicio. El clúster local se conserva en `.runtime/pgdata` y escucha solo en `127.0.0.1:55433`, con autenticación local de confianza para esta demostración. El script utiliza el mismo clúster y la misma base `prevencion` que la versión anterior, sin borrarlos.

La mochila y los acuerdos familiares conservan sus claves `m2.mochila.v1` y `m2.plan.v1`. Para recuperar las marcas de la versión React, utiliza el mismo navegador y origen: por ejemplo `http://localhost:3000`. `localhost`, `127.0.0.1` y puertos diferentes tienen almacenamientos separados.

### 5. Actualizar después de que se publique una nueva versión

Con la web detenida, desde la raíz del repositorio clonado:

```powershell
git pull --ff-only origin main
```

Si termina sin errores, vuelve a ejecutar `INICIAR-DEMO.ps1`. El script reinstala las dependencias de Angular cuando el lockfile cambia y recompila ambos componentes. Si Git avisa de modificaciones locales o ramas divergentes, conserva tus cambios y resuélvelo con el equipo antes de actualizar. Los cambios deben estar guardados en commits y subidos al remoto para que otras personas los reciban.

## Estructura y desarrollo

```text
prevencion-peru-angular-spring/
├── frontend-angular/           # Interfaz independiente Angular 22.3
│   ├── src/app/core/           # API, territorio y marcas locales
│   ├── src/app/pages/          # Plantillas de las cinco secciones
│   ├── src/app/shared/         # Fuentes, iconos y Leaflet
│   └── scripts/                # Offline y aceptación con navegador
├── backend-spring/             # API Spring Boot 4.2 / Java 25
│   ├── src/main/java/pe/cibertec/prevencion/
│   ├── src/test/               # Reglas, contratos y PostgreSQL
│   └── mvnw.cmd                # Maven Wrapper
├── database/001_initial.sql    # Esquema compatible con la versión anterior
├── data/                      # Catálogos, UBIGEO y límites del piloto
├── tests/fixtures/             # HTML oficial de referencia para el parser
├── docs/                      # Fuentes, migración y evidencias
├── INICIAR-DEMO.ps1
└── DETENER-DEMO.ps1
```

Para desarrollo con recarga de la interfaz, ejecuta el backend en la terminal principal con `INICIAR-DEMO.ps1`. En otra terminal:

```powershell
cd frontend-angular
npm.cmd start
```

Abre **http://localhost:4200/prevencion**. El proxy de Angular envía `/api` al backend en `localhost:3000`. Si utilizas otro puerto de backend, ajusta `frontend-angular/proxy.conf.json`. El modo offline se verifica en la versión compilada servida por Spring, no en `ng serve`.

## Configuración manual de Spring Boot

Para utilizar un servidor PostgreSQL ya instalado en lugar del clúster del script, crea la base `prevencion` y configura en PowerShell:

```powershell
$env:JAVA_HOME = 'C:\ruta\de\tu\jdk-25'
$env:DB_URL = 'jdbc:postgresql://localhost:5432/prevencion'
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = 'TU_CLAVE_LOCAL'
$env:SERVER_PORT = '3000'
$env:DATA_MODE = 'postgres'
$env:SENAMHI_SYNC = 'true'
npm.cmd ci --prefix frontend-angular
npm.cmd run build --prefix frontend-angular
cd backend-spring
.\mvnw.cmd package
& "$env:JAVA_HOME\bin\java.exe" -jar target\prevencion-backend-2.0.0.jar
```

La aplicación migra y carga los catálogos del piloto al arrancar (`SEED_PILOT=true` por defecto). `SEED_PILOT=false` omite la carga si el entorno ya está preparado. `.env.example` documenta variables; Spring no carga automáticamente un archivo `.env`. El lanzador solo reconoce de un `.env` local los enlaces opcionales `M3_URL` y `M4_URL`. Las credenciales son variables del proceso.

Para demostrar sin base de datos local:

```powershell
powershell -ExecutionPolicy Bypass -File .\INICIAR-DEMO.ps1 -Snapshot
```

Se identifica la copia de demostración y se desactiva la sincronización persistente. JDK y Node siguen siendo necesarios para compilar.

## Funciones conservadas

1. **Preparación:** explicación, comunicado histórico ENFEN, guías Antes/Durante/Después y tres acuerdos persistentes.
2. **Avisos:** consulta automática de SENAMHI desde Java, validación de identificadores, ámbitos y fechas, correcciones/retiros, historial, última consulta exitosa y fallo diferenciado. Frecuencia 30 min. El botón ciudadano vuelve a leer el estado de M2; no permite publicar.
3. **Mapas:** Trujillo 2017 y San Idelfonso 2015, PDF exacto, leyendas, vista de lista, cobertura ausente y rutas operativas solo para capas explícitamente confirmadas.
4. **Mochila:** categorías, utilidad, obtención orientativa, pendientes y marcas por identificador estable.
5. **Salud:** primero Dónde atenderme; luego prevención y mapa/tabla de dengue. Boticas y establecimientos abren búsquedas externas de Google Maps. Los horarios publicados no equivalen a atención confirmada.

La selección territorial conserva departamento, provincia y distrito **por nombre**, usando UBIGEO como clave interna. El catálogo INEI es de 2022: 1891 distritos. El piloto contiene 12 distritos; la capa MINAM contiene 11 polígonos y se avisa la geometría faltante. Guías y mochila siguen disponibles en cualquier selección.

**Dengue sigue usando datos sintéticos identificados**, como en la versión anterior. Migrar el stack no implica haber importado estadísticas CDC. Se mantienen los ejemplos 5 de 20 = 25 %, cero y falta de datos; el total provincial se calcula antes de filtrar un distrito. Los planos son históricos y su presencia no confirma rutas actuales.

Después de una carga completa y el mensaje «Guías y mochila listas para usar sin conexión», desconecta la red y recarga. La interfaz, las fuentes tipográficas locales, las guías y la mochila se conservan. Los avisos son una copia sin vigencia actual verificada. Las teselas, documentos oficiales y Google Maps necesitan conexión. El service worker nuevo tiene alcance `/prevencion/` y sustituye el de M2 anterior; no reserva navegación de otros módulos.

Para sincronizar SENAMHI manualmente, con variables de base configuradas y el JAR compilado:

```powershell
& "$env:JAVA_HOME\bin\java.exe" -jar backend-spring\target\prevencion-backend-2.0.0.jar --sync-once
```

## API e integración futura

Las rutas antiguas `/api/...` se mantienen para compatibilidad y hay un alias versionado independiente `/api/v1/prevencion/...`. Por ejemplo:

| GET | Resultado |
|---|---|
| `/api/health` | Estado y stack, versión 2.0.0 |
| `/api/territorios?departamento=13&provincia=1301` | Listas dependientes por nombre |
| `/api/guias`, `/api/mochila`, `/api/contexto` | Catálogos con fuentes |
| `/api/avisos?ubigeo=130101` | Avisos y estado de sincronización |
| `/api/mapas?tipo=inundacion&ubigeo=130101` | Cobertura y planos |
| `/api/mapas/:id` | Ficha y leyenda |
| `/api/centros?ubigeo=130101` | Establecimientos revisados |
| `/api/cortes` | Periodos y cobertura |
| `/api/dengue?provincia=1301&ubigeo=130101&anio=2025&semana=1` | Conteos y total provincial |
| `/api/geometria` | Límites oficiales referenciales del piloto |

La API pública es de solo lectura. No se conecta a `meteoro_ia`, Ollama ni a `/api/v1/reports`. PostGIS es una extensión compatible que podrá usarse al integrar; no se exige en este módulo porque no consulta geometrías SQL. Los enlaces `M3_URL` y `M4_URL` siguen siendo opcionales y están vacíos por defecto.

## Pruebas

Pruebas de Angular:

```powershell
npm.cmd ci --prefix frontend-angular
npm.cmd test --prefix frontend-angular
```

Reglas y API Java:

```powershell
cd backend-spring
.\mvnw.cmd test
```

Para incluir la prueba de PostgreSQL real, prepara una base de prueba y configura `M2_TEST_DB_URL=jdbc:postgresql://127.0.0.1:PUERTO/BASE` antes de ejecutar Maven. Esa prueba carga el piloto y elimina solo su aviso `m2-java-test`; úsala en una base de desarrollo.

Con Spring Boot iniciado en 3000 y Google Chrome instalado, desde `frontend-angular`:

```powershell
node scripts/browser-checks.js
node scripts/edge-checks.js
node scripts/reflow-checks.js
node scripts/map-fallback-check.js
node scripts/theme-migration-checks.js
```

Para otro puerto define `$env:M2_BASE_URL='http://localhost:3100'`. Resultados y capturas: `docs/evidencia/angular-spring`. Consulta [PRUEBAS.md](docs/PRUEBAS.md), [MIGRACION.md](docs/MIGRACION.md) y [FUENTES.md](docs/FUENTES.md).

## Errores frecuentes

| Situación | Solución |
|---|---|
| No se encuentra `INICIAR-DEMO.ps1` | Abre en VS Code la carpeta raíz que contiene frontend y backend. |
| No se detecta Java | Instala JDK 25 o superior compatible y configura `JAVA_HOME` con su carpeta raíz. |
| Node incompatible | Usa 22.22.3+, 24.15+ o 26.x; reinicia VS Code después de instalarlo. |
| Fallo al descargar Maven o npm | La primera compilación requiere internet. Revisa el mensaje del proveedor y vuelve a intentar. |
| El JAR no se puede reemplazar al compilar | Detén primero la aplicación Java con Ctrl+C. Windows puede mantener abierto el archivo mientras se ejecuta. |
| Puerto ocupado | Detén la instancia anterior o utiliza los parámetros de puerto del script. |
| Se sigue viendo la página antigua | Detén el servidor anterior, vuelve a iniciar el nuevo y recarga. Angular reemplaza el service worker legado de M2 al cargar. |

Pendientes conservados: corte oficial CDC, UBIGEO más reciente, mayor cobertura de establecimientos y confirmación municipal de planes vigentes. El estado de pruebas y estos límites no se sustituyen por datos inventados durante la migración.
