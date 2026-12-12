# Meteoro IA — Propuesta de solución (borrador para validar)

## Problema

Durante episodios de lluvias intensas asociados al Fenómeno El Niño, los ciudadanos observan aniegos, desbordes de desagüe, vías bloqueadas, deslizamientos y daños en infraestructura. Sin un canal organizado de reportes, esa información puede quedar dispersa y las autoridades o equipos de respuesta pueden tardar en conocer lo que ocurre en cada zona.

En Trujillo y La Libertad, donde existen antecedentes de afectaciones por lluvias y activación de quebradas, contar con reportes ciudadanos ordenados y geolocalizados puede ayudar a tener una visión más clara de las incidencias.

## Solución propuesta

**Meteoro IA** es una aplicación web responsive que permite a los ciudadanos registrar incidencias relacionadas con el Fenómeno El Niño mediante una descripción, ubicación y evidencia fotográfica. Un componente de inteligencia artificial analiza el texto para sugerir el tipo de incidencia, una prioridad orientativa y posibles reportes similares.

Un panel administrativo permite revisar la información, corregir las sugerencias de IA, validar reportes y actualizar su estado. Los reportes con ubicación disponible pueden visualizarse en un mapa.

## Usuarios objetivo

- Ciudadanos de Trujillo y La Libertad que necesitan comunicar una incidencia.
- Personal autorizado o responsables de revisión que necesitan organizar, verificar y dar seguimiento a los reportes.

## Funcionalidades del prototipo

1. Registro ciudadano de incidencias con descripción, ubicación y fotografía.
2. Clasificación asistida por IA: inundación, deslizamiento, desagüe colapsado, vía bloqueada, infraestructura dañada, servicios afectados u otra incidencia.
3. Sugerencia de prioridad orientativa para apoyar la organización de la revisión.
4. Detección de reportes semánticamente similares para identificar posibles incidentes relacionados.
5. Panel administrativo para revisión humana, validación y seguimiento.
6. Mapa de incidencias con reportes geolocalizados.

## Uso de inteligencia artificial

Se considera reutilizar la experiencia del equipo con Qwen3:4b para interpretar y clasificar descripciones y BGE-M3 para comparar semánticamente reportes. La disponibilidad y el rendimiento de los modelos se comprobarán durante la implementación.

La IA no declara oficialmente el nivel de riesgo, no sustituye a las autoridades ni emite instrucciones de evacuación. Sus resultados son sugerencias que deben ser revisadas por una persona autorizada. Un reporte parecido no se elimina automáticamente.

## Tecnologías previstas

- Angular para la aplicación web responsive.
- Java y Spring Boot para la API REST.
- PostgreSQL y PostGIS para guardar reportes y ubicaciones.
- Servicio de IA desacoplado para clasificación y similitud semántica.
- Leaflet y OpenStreetMap para la visualización cartográfica.

## Viabilidad e integración

El módulo se desarrollará de forma independiente y expondrá una API REST documentada. Esto permitirá que otros módulos de la solución integral consuman reportes y ubicaciones sin acceder directamente a nuestra base de datos ni depender de nuestra implementación interna.

## Impacto esperado

Organizar en un solo canal la información reportada por la ciudadanía, facilitar la identificación de incidencias relacionadas y ofrecer a los responsables una herramienta para revisar y dar seguimiento a lo que ocurre en distintos sectores.

El prototipo no reemplaza los canales oficiales de emergencia ni garantiza atención inmediata. La información oficial y las recomendaciones de seguridad deberán proceder de las entidades competentes.

---

**Estado:** borrador técnico para revisión del equipo y validación con los mentores. No presentar como implementación terminada.
