# Cari-Dad v6.3 · Integración desde la rama main

## Qué se comparó

El archivo Cari-Dad-main.zip recibido contenía 349 archivos. Frente a la entrega local 6.1 se modificaron 11 archivos, sin altas ni bajas. La comparación ignora diferencias en los finales de línea. El ZIP no incluye el historial de Git, por lo que no identifica la autoría. El servidor, el esquema SQL y las dependencias de Angular coinciden con la v6.1. Faltaban los retiros de la v6.2.

## Cambios que llegaron en el ZIP

| Archivo | Diferencia respecto de 6.1 |
|---|---|
| frontend-angular/src/app/core/solare.service.ts | Amplía destinos de navegación, registra fallos de conexión y aumenta la espera de n8n de 22 a 45 segundos. |
| frontend-angular/src/caridad.css | Mejora el contraste en las conversaciones y adapta el formulario y las tarjetas al ancho del teléfono. |
| frontend-angular/src/navegacion.css | Añade 271 líneas de estilos para pantallas pequeñas, orientación horizontal, tablas y panel flotante. |
| frontend-angular/angular.json | Desactiva la analítica de Angular CLI. |
| PROMPT_SISTEMA_SOLARE_N8N.txt | Actualiza la guía de respuestas, las consultas de datos y las etiquetas de navegación. |
| README.md | Amplía las instrucciones de instalación en Windows, PostgreSQL, pgAdmin, tablas, módulos y pruebas. |
| docs/ADMINISTRACION.md | Reintroduce instrucciones anteriores a la autenticación actual. |
| docs/INCIDENCIAS.md | Describe una demo antigua con seguimiento por código. |
| docs/INTEGRACION-EQUIPO.md | Cambia las notas de integración del equipo. |
| docs/VERIFICACION-CARIDAD.md | Cambia las instrucciones de verificación de la demo. |
| package.json | Cambia el número de versión raíz de 5.0.0 a 4.0.0. La entrega integrada usa 6.3.0. |

## Qué se conservó y qué se adaptó

- Al entrar directamente en /admin se carga desde el inicio la vista de gestión para evitar que se dupliquen las solicitudes de sesión.
- Continúan las mejoras de contraste, los botones rápidos desplazables, el modo horizontal y la espera de 45 segundos. Al girar el teléfono, el chat conserva el final de la conversación si ya se estaba leyendo el último mensaje.
- El chat flotante ofrece las preguntas visibles de Administración → Chatbot. En modo Solo preguntas frecuentes, las respuestas se resuelven localmente. También hay accesos a Alertas y Evacuación en el modo completo.
- Las etiquetas de navegación de Solare se comprueban contra una lista de destinos públicos. Una respuesta antigua que intente dirigir a un formulario retirado ofrece Comunidad e indica que los avisos son públicos. No se publica automáticamente el contenido de la consulta.
- Se mantienen las redirecciones de la v6.2, el resumen con actividad reciente y la moderación de Comunidad. No se borran los registros históricos. Los servicios antiguos de registro y seguimiento quedan desactivados en Cari-Dad.
- El código editable usa el puerto 3000 por defecto. El ZIP de la demo usa 3021. El panel se abre en /admin. Para el acceso de prueba local se mantienen admin y 12345. Para el sitio compartido se requiere Google y una cuenta autorizada.

## Cómo integrar los archivos

1. Trabaja en una rama nueva creada desde la última versión del equipo. El ZIP de cambios se calculó contra el Cari-Dad-main.zip de esta entrega. Si main avanzó desde esa descarga, compara primero los archivos que hayan cambiado en ambos lados.
2. Copia el contenido de la carpeta de cambios en la raíz donde están frontend-angular y backend-spring. Conserva las rutas y revisa git diff y los archivos nuevos en git status. No hace falta borrar archivos.
3. Inicia la versión editable con INICIAR-CARIDAD.ps1. Prueba en /comunidad que no haya accesos privados y en /admin que no exista Casos básicos. En Chatbot añade una pregunta y comprueba que se ofrece en el chat.
4. Haz un commit en tu rama y solicita revisión antes de combinar con main. El ZIP completo y la demo se distribuyen aparte.
5. Quien gestiona n8n debe revisar PROMPT_SISTEMA_SOLARE_N8N.txt y aplicar el contenido en el mensaje de sistema del agente. Guardar el archivo en GitHub no actualiza el flujo externo. Verifica las herramientas y sus URL públicas antes de activar las consultas de datos en vivo. No incluyas secretos en Git.

## Alcance de la comprobación

Las pruebas del chat usan respuestas simuladas y cortes de conexión. No prueban disponibilidad, latencia ni exactitud del proveedor real. La demo local es independiente de la base PostgreSQL de producción.
