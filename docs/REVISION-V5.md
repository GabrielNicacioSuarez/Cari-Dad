# Cari-Dad v5 · Revisión del 18 de diciembre de 2026

Se tomó como base Cari-Dad-main.zip. La comparación corresponde al contenido de los archivos frente al paquete Cari-Dad-GitHub v4. El ZIP no contiene el historial Git, por lo que no se atribuyen cambios a integrantes concretos.

## Lo que llegó del equipo

- Comunidad incorpora mapa, filtros, publicaciones, respuestas, clasificación, avisos similares, resumen y moderación. El mapa público comparte ubicaciones aproximadas. Evita nombres, direcciones particulares y datos privados.
- Clima incorpora pronóstico, selector de zona y consejos. Los datos dependen de la conexión y la disponibilidad del proveedor.
- Prevención incorpora información ENFEN y SENAMHI, nuevos planos y fotografías, mochila, evacuación, directorio de salud, dengue y edición de fichas.
- Contactos incorpora cuentas ciudadanas opcionales para las tarjetas SOS. La identidad ciudadana se mantiene separada de los permisos administrativos.
- Solare incorpora navegación guiada y un servicio de conversación n8n. La dirección de ese servicio ya estaba en el ZIP recibido y es visible en el cliente. No envíes información sensible. Antes de desplegar, revisa ese acceso, el consentimiento y los límites de uso con el responsable del flujo.
- El equipo también modificó la instalación como aplicación web, la caché para conexión intermitente, la accesibilidad, las pruebas y el registro de incidencias privadas.

## Lo que cambia en esta entrega

La portada combina una ilustración vectorial original, un símbolo de corazón y montañas, Fraunces en títulos y Manrope en texto. Los archivos principales son frontend-angular/src/costa.css, frontend-angular/public/andes.svg, frontend-angular/public/sello.svg y frontend-angular/src/app/features/home. Se conserva el modo oscuro y el fondo que responde al tiempo local.

El enlace antiguo /reportes abre /comunidad. En Comunidad se puede publicar un aviso vecinal o elegir Registrar incidencia privada. Esta segunda opción abre /incidencia y conserva el seguimiento en /seguimiento. El formulario básico sigue en /reportes/basico. Cada modalidad tiene su propia bandeja.

## Administración

Abre /admin directamente. La web pública no enlaza al panel. Conocer la dirección permite ver la pantalla de acceso. El servidor comprueba los permisos de cada solicitud privada. /gestion redirige al panel y el parámetro demo=1 ya no da acceso. Las cuentas de editor previas pierden el acceso a gestión. El responsable define las cuentas administradoras en CARIDAD_ADMINS.

1. En Portada crea una ficha con título, texto y estado Publicado. La más reciente sustituye el texto de inicio. Ocultar una ficha la archiva y recupera la anterior o el diseño inicial. Puedes mostrarla de nuevo.
2. En la misma sección puedes ocultar o mostrar por separado los accesos rápidos, historias regionales, transparencia y preparación familiar. Abre la portada en otra pestaña y actualiza para ver el cambio.
3. En Comunidad del menú administrativo se crean notas del equipo. Para moderar mensajes vecinales usa Moderar Comunidad. Permite ocultar y restaurar publicaciones y respuestas, corregir categorías o eliminar una publicación. Ocultar permite recuperarla. Eliminar es definitivo.
4. En Noticias, Contactos, Clima, Prevención, Alertas, Chatbot y Donaciones puedes añadir, editar, publicar, ocultar y restaurar fichas con un enlace HTTPS. Aparecen al principio de la sección pública correspondiente. Historial registra los cambios editoriales y de visibilidad.
5. Las fichas nativas de Prevención requieren PostgreSQL. Los catálogos originales, las imágenes, las reglas de IA, los teléfonos originales, los estilos y las integraciones se siguen editando en código. La administración no es un constructor visual de todas las pantallas.

## Demo en Windows

Extrae Cari-Dad-demo-v5.1.zip y ejecuta ABRIR-CARI-DAD.cmd con Java 21 o posterior. Espera unos segundos a que arranque el servidor. Entra en http://127.0.0.1:3016/ y abre http://127.0.0.1:3016/admin en otra pestaña. El usuario es admin. La contraseña de prueba es 12345. Cualquier persona que tenga acceso a la demo local podrá usarla. No uses datos reales ni expongas la demo a internet.

El panel y Comunidad usan una base temporal en memoria. Los cambios duran mientras la aplicación siga encendida. El seguimiento privado de ejemplo se conserva en la pestaña. Las cuentas ciudadanas reales y la edición del catálogo de prevención requieren PostgreSQL. Usa solo datos ficticios. Ctrl+C detiene la demo.

## Comprobaciones

Pasaron 42 pruebas de Angular, 29 del servidor principal y 42 del servicio de incidencias. Se omitieron cuatro que requieren PostgreSQL. La compilación advierte sobre el tamaño inicial de la aplicación y las hojas de estilo de Contactos y Gestión. Se verificaron el acceso local, el cierre de sesión, el cambio de visibilidad y la presentación de la portada y Comunidad en el navegador. No se comprobó el funcionamiento conjunto de OAuth real, PostgreSQL, PostGIS, n8n, Ollama ni los avisos en tiempo real.

Revisa el contenido antes de publicar. El servidor local es para demostraciones. La puesta en producción requiere HTTPS, configuración de secretos, protección contra abuso y revisión de permisos, privacidad y fuentes.

