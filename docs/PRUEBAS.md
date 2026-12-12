# Aceptación de la migración Angular / Spring Boot 2.0

Fecha: 11/12/2026, hora Perú. Se conserva la aplicación independiente. Comparación de referencia: Meteoro IA, commit `b71c9dd`. No se conectaron sus servicios ni se enviaron cambios a GitHub.

## Entorno y evidencia

- Node 24.19, Angular 22.3, TypeScript 6, Spring Boot 4.2, Maven Wrapper 3.9.16.
- OpenJDK 26.0.2.1, compilación con objetivo Java 25.
- PostgreSQL 18.6 real en una base de desarrollo con datos de la versión anterior.
- Google Chrome, pruebas automáticas a 360, 768 y 1440 CSS px; reflujo equivalente a zoom 200 % y modo oscuro en las cinco secciones.
- `backend-spring/target/surefire-reports`: reglas, contratos HTTP y PostgreSQL.
- `docs/evidencia/angular-spring`: resultados JSON y capturas de esta versión. Las capturas de React en el directorio superior pertenecen al avance anterior; no se presentan como validación de Angular.

## P01–P14

| Prueba | Resultado comprobado en la migración |
|---|---|
| P01 | Java y navegador muestran 5 de 20 = 25 % y mantienen el denominador provincial al cambiar de distrito. |
| P02 | Cero y falta de datos se distinguen. Cobertura incompleta y total cero no producen porcentajes. Advertencia de salud y fuente visibles. |
| P03 | Reloj de prueba: antes, inicio inclusivo, fin exclusivo y retirado. Parser SENAMHI valida índice y ficha. Error y consulta exitosa vacía se distinguen. Sincronización real desde Java registrada en PostgreSQL. |
| P04 | Marcar, recargar, desmarcar y reordenar catálogo conserva IDs y contador. Las claves antiguas de React se recuperan. |
| P05 | Teclado y foco, copia offline de guías y mochila con recarga, fallo de localStorage con aviso y estado de sesión. |
| P06 | PostgreSQL real: dos cargas conservan la cantidad de registros; la corrección por ID actualiza una ficha. Esquema y datos de la versión anterior conservados. |
| P07 | PDF p. 69, mapa 23 / plano 09, 2017, leyenda medio/alto, ámbito y enlace exactos. Distritos sin cobertura no heredan el plano de Trujillo. |
| P08 | Evacuación histórica sin rutas operativas; un fixture efímero con aplicabilidad simulada confirmada dibuja línea y punto. No se publica como plan real. |
| P09 | ENFEN conserva fecha y ámbito históricos; no se transforma en aviso local. |
| P10 | Tres etapas, navegación a mapas/mochila y acuerdos persistentes con clave separada. |
| P11 | Fuente ausente rechazada por Java; varias fuentes y enlace marcado como caído en fixture se muestran con fecha y revisión pendiente. |
| P12 | Selector nacional por nombres, cambio de zona limpia descendientes y resultados. Avisos conservan su ámbito provincial o departamental. |
| P13 | Recorridos y redimensionado entre 360–1440 sin desbordamiento. Leaflet reajusta tamaño. Reflujo equivalente 200 % y modo oscuro verificados. |
| P14 | Enlaces Google Maps de El Porvenir/Trujillo y Lima/Lima; horario por confirmar y atención reciente no confirmada. Sin distrito solicita selección. |

Se ejecutaron **12 pruebas Java, incluida la de PostgreSQL real, y 2 pruebas unitarias Angular**, además de los recorridos del navegador, los casos límite, los tamaños y el modo oscuro. Los JSON registran los resultados concretos de los recorridos. La carga de un corte oficial CDC y la certificación de rutas vigentes continúan pendientes, como antes de la migración.

## Correcciones durante la migración

- Spring usa métodos de acceso a su repositorio para evitar leer campos de un proxy sin inicializar.
- Los selectores Angular se enlazan con `ngModel` para conservar la opción seleccionada cuando llegan sus opciones.
- El enlace de salto al contenido evita la navegación de página provocada por el `base href` de Angular y conserva el foco por teclado.
- El mapa se destruye y su ResizeObserver se desconecta al cambiar de pantalla; sin animaciones que sobrevivan al componente.
- Tema claro/oscuro comprobado después de la actualización de señales de Angular.
- Maven empaqueta con la instancia Java detenida para evitar un JAR bloqueado por Windows.
- Marcas del plan y la mochila preservadas con las mismas claves y sin datos personales.

El zoom 200 % de esta versión se comprobó por reflujo equivalente (720 CSS px, escala 2). La captura de zoom nativo de React se conserva únicamente como evidencia histórica.

## Verificación en la carpeta del usuario

Se ejecutó `INICIAR-DEMO.ps1 -WebPort 3101` desde el repositorio del usuario: instaló Angular, detectó OpenJDK 26, compiló para Java 25, empaquetó Spring Boot y reutilizó PostgreSQL en 55433. `/api/health` confirmó versión 2.0 y modo `postgres`. En esta carpeta se repitieron las 12 pruebas Java, las 2 unitarias Angular, los 11 recorridos principales de navegador y la recuperación de marcas/tema oscuro en tres tamaños, sin fallos.

El comando Java `--sync-once` también terminó con estado `success` consultando SENAMHI. Para la prueba se utilizó una base separada en 55435. El servidor temporal de 3101 se detuvo al terminar; el usuario puede iniciar en el puerto habitual 3000.
