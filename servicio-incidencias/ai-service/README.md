# Servicio de IA

Servicio desacoplado que recibe el texto de un reporte y devuelve sugerencias estructuradas al backend.

## Funciones del prototipo

1. Clasificar la descripción en una categoría del catálogo compartido.
2. Sugerir una prioridad orientativa y redactar un resumen breve.
3. Identificar posibles reportes similares usando similitud semántica.
4. Devolver incertidumbre cuando falte información o el texto sea ambiguo.

## Modelos considerados

- Qwen3:4b para interpretación y clasificación de texto.
- BGE-M3 para representar textos y comparar similitud semántica.

Se reutilizará la experiencia previa del equipo con estos modelos. Antes de fijar la integración se verificará su disponibilidad, consumo de recursos y formato de respuesta en el entorno de la hackatón.

## Reglas de seguridad y calidad

- La IA no declara oficialmente una zona como peligrosa.
- La prioridad es orientativa y requiere revisión humana.
- Un reporte similar nunca se elimina automáticamente.
- La salida se valida contra los catálogos del contrato de API.
- No enviar datos personales innecesarios al modelo.
- No inventar datos faltantes; indicar incertidumbre.

## Contrato

La entrada y salida esperadas están descritas en la sección **Contrato interno del análisis de IA** de [docs/api-contract.md](../docs/api-contract.md).
