# Informe de aceptación P01–P14

Versión 1.0 · 11/12/2026, hora Perú. Responsable de ejecución: Codex con revisión de capturas. Entorno: Windows, Node 24.19, PostgreSQL 18.6 real, Chrome instalado, React en compilación de producción. El archivo Word fue la especificación de referencia; sus pruebas estaban inicialmente pendientes.

## Criterios y evidencia

| Prueba | Ejecución y resultado observado | Alcance / evidencia |
|---|---|---|
| P01 | Cálculo de 5 de 20 = 25 %. Filtrar otro distrito conserva el total provincial. Tabla y mapa usan las mismas filas por UBIGEO. | Dominio, API y navegador. Datos sintéticos claramente identificados. La conciliación de un corte CDC real está pendiente. |
| P02 | Cero confirmado de prueba se presenta como `0`; cobertura desconocida como `Sin dato`. Total cero o incompleto impide porcentaje. Prevención, fuente y aviso de atención médica visibles. | Dos escenarios sintéticos, sin atribuirlos al CDC. |
| P03 | Reloj controlado antes, en inicio, en fin y después. Intervalo inicio inclusivo/fin exclusivo. Retirado no vigente. Fallo simulado conserva última consulta exitosa. Consulta vacía exitosa y fallo producen mensajes distintos. Consulta real SENAMHI exitosa. | `tests/domain.test.js`, `tests/database.test.js`, `scripts/edge-checks.js`, `avisos-actuales.png`. |
| P04 | Marcar dos, recargar, desmarcar uno: contador 1 de 10. Categoría con tres artículos. Reordenar respuesta del catálogo conserva el artículo marcado por ID. | Navegador, almacenamiento real; escenario de reordenamiento interceptado solo en perfil temporal. |
| P05 | Navegación por teclado, foco visible y recorrido a 360 px. Después de carga completa, modo offline del navegador, recarga y navegación: guías y mochila disponibles, marcas conservadas, avisos como copia. Al bloquear localStorage conserva estado de sesión y avisa. | `sin-conexion.png`, informes JSON. No se descargan teselas ni fuentes externas para offline. |
| P06 | Dos cargas completas sobre PostgreSQL real: misma cantidad de filas del corte. Aviso insertado y corregido con misma clave: una fila, título actualizado. API pública rechaza POST. | 1891 distritos; claves únicas. La ficha técnica de prueba se elimina por su ID al finalizar. |
| P07 | PDF p. 69 revisado visualmente. Mapa 23 del plan = plano 09 insertado. Fecha julio 2017, ámbito, leyenda medio/alto y fuente exacta. Zona ajena devuelve cobertura vacía. Mapa y lista comparten ficha. | `plano-historico.png`, `sin-cobertura.png`. No se vectoriza a mano un escenario de riesgo. |
| P08 | San Idelfonso, setiembre 2015: referencia histórica, aplicabilidad actual no confirmada. No dibuja rutas operativas. Fixture validado y marcado como prueba dibuja línea y punto. Offline se advierte que no se verificó vigencia. | Unidad y navegador con fixture efímero. No existe un plan operativo actual certificado para publicar. |
| P09 | Comunicado ENFEN 01-2025 con fecha y ámbito Niño 1+2, identificado histórico. No se incorpora como aviso local SENAMHI. | Dominio y revisión de las tres capturas de Preparación. |
| P10 | Recorrido Antes/Durante/Después, acceso a plano y mochila. Acuerdo marcado sobrevive a recarga; clave independiente de mochila, sin datos personales. | Navegador y `pantalla-360.png`, `pantalla-768.png`, `pantalla-1440.png`. |
| P11 | Se rechaza publicación de registro sin fuente completa. Bloques con dos fuentes se muestran por separado. Fixture de enlace caído conserva fecha y muestra revisión pendiente. Fuentes junto a recomendaciones, estadísticas de prueba, avisos y planos. | Dominio, casos límite y `FUENTES.md`. No se garantiza la disponibilidad futura de recursos externos. |
| P12 | Todo el Perú al iniciar; piloto Trujillo; cambio a Lima limpia provincia/distrito e impide conservar el plano de Trujillo. Aviso regional simulado solo aplica dentro de su ámbito. Guías y mochila independientes de cobertura. | Navegador, dominio y `sin-cobertura.png`. |
| P13 | Recorridos a 360, 768 y 1440 CSS px; 10 cambios de ancho entre 360–1440; sin desplazamiento horizontal de página. Leaflet reajusta tamaño con ResizeObserver. Chrome nativo confirmó 200 %; se guardó captura. Reflujo equivalente 720 CSS px/escala 2 complementa las cinco secciones. | Tres capturas de tamaño, `zoom-200-real.jpg`, `reflujo-200-*.png`. Alcance: Chrome de escritorio, no dispositivos físicos ni otros lectores de pantalla. |
| P14 | Enlaces boticas de El Porvenir/Trujillo/Perú y Lima/Lima/Perú cambian con selección. Sin distrito solicita elegirlo. Hospital Belén muestra dirección, teléfono, horario por confirmar y atención reciente no confirmada. | Navegador. Maps se abre como servicio externo; no se validó atención presencial ni stock de boticas. |

Los archivos `resultados-browser.json`, `reflujo-200.json` y `casos-limite.json` registran el resultado de sus recorridos. Las pruebas de datos y contratos se ejecutan con `npm test`. La captura de zoom nativo corresponde a una comprobación adicional mediante interfaz de Chrome, no a un cambio CSS presentado como zoom real.

## Incidencias corregidas

- Incompatibilidad inicial del plugin React con la versión de Vite: versiones compatibles fijadas en package-lock.
- Acceso a PostgreSQL bloqueado por el aislamiento del proceso inicial: pruebas repetidas contra el servidor local accesible, con migración y carga reales.
- Colisión entre nombre de icono y página Mochila: componente renombrado.
- Error Leaflet `_leaflet_pos` al desmontar con animación: animaciones desactivadas, observador desconectado y mapa detenido antes del desmontaje; repetición sin errores de JavaScript.
- Evaluación de rutas antes de cargar ficha: guardia para capa ausente; se repitió la navegación de mapas.
- Ruta de capturas con espacios codificados: conversión correcta con `fileURLToPath`.
- Geometría referencial de 11 distritos frente a 12 del catálogo piloto: se avisa la falta de geometría, se conserva la tabla y no se inventa un polígono.
- Teselas bloqueadas: aviso explícito de mapa base no disponible; límites y tabla se mantienen. Prueba final a 360 px sin errores de JavaScript ni desbordamiento (`mapa-base-no-disponible.json`).
- Se verificó el script `INICIAR-DEMO.ps1` con creación/carga real de base y también con los puertos predeterminados. Se corrigió la comprobación de salida vacía de PowerShell para crear la base cuando todavía no existe.
- El enlace de salto al contenido se recorta cuando no tiene foco para evitar superposiciones en capturas de página completa; permanece accesible por teclado.

## Límites de aceptación

El primer avance permite demostrar las interacciones y estados P01–P14. Las pruebas sintéticas no certifican estadísticas epidemiológicas, rutas actuales ni atención médica. Para uso operativo faltan las integraciones y confirmaciones enumeradas en README. No se presentó como pasada una validación de corte CDC real ni una aprobación municipal que no existe.
