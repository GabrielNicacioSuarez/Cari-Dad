# Pitch y video · Cari-Dad (Desafío Legión)

Guion pensado para los criterios de las bases: impacto social 25 %, innovación 20 %, viabilidad 20 %, usabilidad 15 %, datos e IA 10 %, presentación 10 %.

## Antes de grabar (prepara la demo)
- Backend en modo PostgreSQL, Ollama encendido y el modelo ya cargado (`ollama run qwen3:1.7b "hola"` una vez).
- Abre la app una vez con internet para que quede guardada sin conexión.
- Ten 3 reportes de ejemplo en Comunidad (inundación, huaico, vía bloqueada) con un punto en Trujillo.
- Graba la pantalla de respaldo por si falla la IA o el internet.

## Video demo (máximo 2 minutos)
| Tiempo | Qué se ve | Qué se dice |
|---|---|---|
| 0:00–0:15 | Portada | "Cuando llega El Niño, las familias de Trujillo no saben qué hacer, dónde pedir ayuda ni qué zonas evitar. Cari-Dad lo reúne en un solo lugar." |
| 0:15–0:40 | Avisos oficiales y clima | "Avisos de SENAMHI y ENFEN con fecha de consulta, y clima con sensación térmica." |
| 0:40–1:10 | Comunidad: mapa, filtros, publicar un reporte, resumen con IA | "Cualquiera reporta con ubicación. La IA sugiere la categoría, resume la zona y retiene datos personales para revisión." |
| 1:10–1:30 | Evacuación y ayuda: usar ubicación, ayuda más cercana, ruta a pie | "Muestra la ayuda más cercana y las zonas que la comunidad reporta como peligrosas." |
| 1:30–1:45 | Modo avión y recarga | "Funciona sin conexión: la instalas y sigue disponible." |
| 1:45–2:00 | Transparencia: uso de IA y fuentes | "Declaramos qué usa IA y citamos fuentes oficiales. La IA no reemplaza al Estado ni a un médico." |

## Pitch de 7 minutos (pitch + demo)
1. **Problema (1 min).** El Niño Costero 2017 y la amenaza actual. Información dispersa, poca conexión, adultos mayores. Usa 1 o 2 cifras que puedas citar (INDECI, ENFEN).
2. **Usuario (30 s).** Familia de una zona expuesta en Trujillo; adulto mayor con celular básico.
3. **Solución y demo (3 min).** Sigue la tabla del video, con más calma. Cierra con Solare (voz) y la tarjeta SOS.
4. **Por qué es distinto (1 min).** Comunidad con IA y moderación, evacuación con datos de los vecinos, instalable y sin conexión, transparencia de IA y fuentes.
5. **Viabilidad y plan (1 min).** Angular, Spring, PostgreSQL y Ollama local, sin costos de API. Plan: piloto con municipalidad y Defensa Civil, capas de SIGRID/CENEPRED, alertas por mensaje, otras provincias.
6. **Cierre (30 s).** Impacto esperado y qué piden: validar contactos y albergues con la autoridad.

## Preguntas probables del jurado
- **¿Cómo evitan información falsa?** Los reportes se marcan "sin verificar", la IA detecta datos personales y ofensas, y un moderador puede ocultar o recategorizar.
- **¿Y si la IA falla o no hay internet?** Hay reglas automáticas de respaldo y la app funciona sin conexión con la última copia.
- **¿De dónde salen los datos?** SENAMHI, ENFEN, CDC Perú, INDECI/CENEPRED, OpenStreetMap y Open-Meteo, con fecha. Ver `docs/FUENTES.md`.
- **¿Qué falta?** Lista oficial de albergues y teléfonos confirmados (se pedirá a la municipalidad), buscador de precios propio de medicinas (hoy enlaza al Observatorio de DIGEMID).
- **¿Privacidad?** La ubicación del usuario no se envía al servidor en Evacuación; las ubicaciones de los reportes se redondean a unos 1 000 m.

## Antes de presentar, revisar
- Quitar o verificar los números de Yape y banco de Solare y Donaciones.
- Confirmar teléfonos y direcciones del directorio de Contactos.
