# Cari-Dad v6.4 · Guía del equipo

## Presentar la demo en Windows

1. Descomprime Cari-Dad-demo-v6.4.zip. Conserva los archivos en la misma carpeta.
2. Instala Java 21 o superior si el equipo todavía no lo tiene. Haz doble clic en ABRIR-CARI-DAD.cmd y deja la consola abierta.
3. Abre la [web pública](http://127.0.0.1:3024/) y el [panel privado](http://127.0.0.1:3024/admin) en pestañas distintas. Usa **admin** y **12345** únicamente en esta demo local.
4. En **Prevención → Editar fichas originales**, elige **Mochila**, pulsa **Editar** en un artículo y modifica su título. Conserva la fuente y pulsa **Guardar y publicar**. Comprueba el resultado en **Ver en la página**. Si ya tienes la mochila abierta en otra pestaña del mismo navegador, se actualizará al guardar. Para deshacer la prueba, vuelve a editar el artículo y escribe el título anterior.
5. En Portada cambia el título, pulsa «Guardar y publicar» y vuelve a la pestaña pública. Pulsa «Ocultar» para recuperar el diseño de base. Las otras pestañas del mismo navegador reciben el cambio. Otras sesiones activas actualizan el catálogo cada 30 segundos o al recuperar el foco.
6. Detén el servidor con Ctrl+C. Las ediciones del catálogo, las alertas de distrito y la configuración del panel se guardan en la carpeta datos de esa copia. No compartas esa carpeta. Cada persona que descomprima el ZIP tendrá una demo independiente.

## Alertas

- **Emergencia por distrito**. En Alertas pulsa «Gestionar emergencias» y «Nueva alerta». Elige departamento, provincia y distrito. Indica fenómeno, situación, riesgo, sector, detalle, instrucciones y vigencia de 1 a 24 horas. La casilla de verificación corresponde al equipo que revisa el evento. Al actualizar, el plazo se cuenta de nuevo. Cierra el evento cuando termine. Comprueba el resultado en [Alertas](http://127.0.0.1:3024/alertas). La portada muestra el total nacional de alertas activas del equipo.
- **Simulación**. Usa [los ejemplos ficticios](http://127.0.0.1:3024/alertas?demo=1) para una exposición. Sal de la simulación para ver los eventos que publiques. La ubicación es opcional y el navegador puede pedir permiso. También puedes elegir el distrito manualmente.
- **Aviso preventivo**. La zona inferior de Alertas sirve para publicar recordatorios por departamento con fuente HTTPS y fecha de fin. Aparecen en [Avisos oficiales](http://127.0.0.1:3024/prevencion/avisos) identificados como mensajes del equipo. El panel no modifica las fuentes oficiales. La demo no sincroniza SENAMHI en vivo. No se envían SMS ni notificaciones con el navegador cerrado.

## Resumen de administración

Desde el resumen puedes abrir la moderación de Comunidad, consultar las fichas visibles y los borradores y revisar la actividad reciente. El registro privado y la consulta por código se retiraron. Los enlaces anteriores ahora llevan a Comunidad o al panel según corresponda. Se mantienen los datos históricos sin mostrarlos en el panel.

## Controles por sección

| Sección | Qué se puede hacer |
|---|---|
| Donaciones | Editar campañas, ocultar entidades y gestionar puntos de acopio con horario, necesidades y coordenadas. El QR se genera con el enlace de la organización. Verifica el dominio antes de publicar. No se editan cuentas bancarias. |
| Prevención | Publicar guías adicionales de preparación, salud, mapas y evacuación. Añadir artículos complementarios a la mochila. Pulsa «Editar fichas originales» para modificar el contenido base desde la demo o con PostgreSQL. |
| Alertas | Gestionar emergencias distritales y avisos preventivos según las instrucciones anteriores. |
| Noticias | Añadir noticias y actualizar las existentes con fecha, categoría, entidad, departamentos, fuente, foto y crédito. Usa una URL HTTPS de imagen o una ruta del proyecto. La edición publicada pasa al inicio. |
| Contactos | Editar el directorio local, teléfonos, horarios y ubicación. Las líneas nacionales se mantienen aparte. Los cambios locales no reciben una marca de verificación automática. |
| Chatbot | Configurar el saludo, activar o pausar Solare y crear preguntas frecuentes. Las preguntas visibles también aparecen como botones en el chat flotante. Las respuestas directas funcionan localmente y se activan al elegir la pregunta o escribirla tal cual. El modo completo depende del servicio externo n8n para el resto de las consultas. |
| Portada | Cambiar texto, imagen, tinte, botones, destinos y orden de noticias y accesos. Mostrar u ocultar cuatro bloques. |
| Comunidad | Fijar mensajes y abrir la moderación de aportes y respuestas. La persistencia de las conversaciones depende del servicio de Comunidad. |
| Clima | Destacar una ciudad, escribir una recomendación y elegir °C o °F. Los datos meteorológicos dependen del proveedor y no son editables. |

Las fichas ocultas pueden restaurarse. Un cambio oculto en una ficha de base también oculta la ficha original. En las configuraciones únicas se recuperan los valores predeterminados. El historial registra las operaciones del equipo. Si otra persona cambia una ficha durante la edición, vuelve a cargar la página antes de editar de nuevo.

## Código editable y despliegue

Abre Cari-Dad-v6.4 en Visual Studio Code y sigue README.md. El código usa el puerto 3000 por defecto. Los formularios están en frontend-angular/src/app/features/admin, la sincronización en core/catalog.ts y el tema en frontend-angular/src/laguna.css. El servidor usa CatalogApi.java y EmergencyAlertsApi.java. La tabla del catálogo se crea al iniciar la gestión. Para instalaciones existentes de PostgreSQL verifica que se aplicó la tabla cd_emergency_alerts de database/001_initial.sql.

Para una instancia compartida usa PostgreSQL y cuentas de Google autorizadas según docs/ADMINISTRACION.md. No publiques la contraseña de demostración como credencial real. La ruta privada requiere sesión y el servidor valida los cambios. Compartir un ZIP no sincroniza equipos. Los servicios externos de IA y datos en vivo requieren su configuración correspondiente.

