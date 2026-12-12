# Migración local 2.0 · Angular / Spring Boot

Solicitud: conservar las funciones de Prevención, mantener su repositorio independiente y alinear el stack y el diseño con Meteoro IA, **sin integrar los trabajos ni subir los cambios a GitHub**.

Referencia de diseño y stack revisada: `GabrielNicacioSuarez/meteoro-ia`, commit `b71c9dd61745c5749bd1ee5dc21efa9282d2fa6f`. Se toman como referencia Angular 22.3, Spring Boot 4.2, Java con objetivo 25, PostgreSQL y Leaflet; colores, tipografías, marca, botones, radios y modo oscuro. Los componentes de Prevención y su backend son propios de este módulo. No se importan el formulario de incidencias, la IA ni las tablas del otro proyecto.

| Antes | Ahora |
|---|---|
| React / JavaScript / Bootstrap / Vite | Angular 22.3 / TypeScript / estilos cívicos compatibles |
| Express / node-postgres | Spring Boot 4.2 / Java 25 / Spring JDBC |
| Scripts Node para migración y carga | Migración y carga idempotente en Java |
| Parser SENAMHI en JavaScript | Parser validado y tarea programada en Java |
| Service worker con alcance raíz | Service worker propio con alcance `/prevencion/` |
| PostgreSQL, JSONB y claves originales | Mismo esquema y claves; sin borrado de base |
| Marcas `m2.plan.v1`, `m2.mochila.v1` | Claves conservadas y verificadas |

Se mantienen los contratos `/api`, con alias `/api/v1/prevencion` para facilitar acuerdos posteriores. Cada módulo conserva su propiedad de datos y su funcionamiento independiente.

La compilación produce un JAR que incluye Angular y los catálogos. El usuario continúa abriendo `http://localhost:3000/prevencion`, de modo que las marcas del navegador son recuperables usando el mismo origen. No hay un servidor Express intermedio.

El script local admite JDK 25 o superior compatible y detectó OpenJDK 26 instalado en esta computadora. El objetivo del bytecode sigue siendo Java 25. Maven Wrapper se incluye para reproducibilidad. La aplicación no necesita Ollama ni PostGIS para sus funciones actuales.

La migración no importa estadísticas oficiales nuevas: se conserva la identificación de dengue sintético, ENFEN histórico, planos históricos, fuente y cobertura. Esos pendientes permanecen explícitos.

Estado inicial de la migración: se completó localmente sin commits ni push, según la solicitud original. Posteriormente, el usuario autorizó publicarla en un repositorio nuevo y público: `thifanyLis/prevencion-peru-angular-spring`. El repositorio anterior se conserva como remoto `react-v1`; `origin` apunta al nuevo. Ambos módulos del equipo siguen separados.
