# Cari-Dad v4
**[Nuevo módulo de incidencias, mapa y seguimiento](docs/INCIDENCIAS.md)** · [Probar reportes](http://127.0.0.1:3014/reportes) · Guía de administración

## Presentar el panel sin cuentas

1. Descomprime Cari-Dad-demo-v4.zip y ejecuta ABRIR-CARI-DAD.cmd con Java 21 o posterior.
2. Abre [el panel de prueba](http://127.0.0.1:3014/gestion?demo=1). Selecciona Pendientes, abre Revisar y cambia el estado de un reporte. Comprueba el resultado en Historial.
3. En Noticias puedes crear un borrador. Para probar la opción Publicado incluye una fuente HTTPS. En Equipo puedes simular altas o retiros de editores. Usa solo ejemplos ficticios.
4. Recargar restablece la demostración. Salir vuelve a la pantalla de acceso. Para apagar el servidor pulsa Ctrl+C en la terminal.

La demostración se ejecuta en memoria en el navegador local. Solo se ofrece en localhost o 127.0.0.1 con la gestión real desactivada. No abre una sesión administrativa, no escribe en PostgreSQL ni publica en la web. En el proyecto recompilado que usa el puerto 3000 la ruta equivalente es http://localhost:3000/gestion?demo=1.

## Activar Google para pruebas del equipo

Este paso requiere acceso del responsable del proyecto en Google y una base PostgreSQL independiente. Ninguna clave ni correo real se incluye en los ZIP. No envíes claves por chat, correo o Git.

1. Prepara una base vacía dedicada a Cari-Dad con autenticación por contraseña y un rol propio que pueda crear tablas en esa base. Al iniciar, Spring crea las tablas de gestión y carga el catálogo de prevención. Evita el modo de confianza del antiguo iniciador de M2 para datos reales.
2. En [Google Cloud](https://console.cloud.google.com/) configura la aplicación y sus usuarios de prueba en Google Auth Platform. Crea un cliente OAuth de tipo aplicación web. Para este ejemplo registra exactamente `http://localhost:3000/login/oauth2/code/google` como URI de redirección autorizada. Conserva el identificador y el secreto fuera del código. Los permisos solicitados son openid y email.
3. Descomprime los dos paquetes en una misma carpeta. Abre Cari-Dad-v4 en VS Code. Utiliza una terminal PowerShell con Java 21 o superior en JAVA_HOME o PATH para el JAR incluido. Si tienes ambos paquetes contiguos, ejecuta desde la carpeta de código lo siguiente.

```powershell
.\INICIAR-GESTION.ps1 -Jar '..\Cari-Dad-demo-v4\Cari-Dad.jar'
```

4. El iniciador pide el cliente Google, secreto, correos de administradores separados por coma, URL JDBC, usuario y contraseña PostgreSQL. Usa por ejemplo `jdbc:postgresql://127.0.0.1:5432/caridad` si esa es tu base. Las claves se escriben sin mostrarse. El script admite las variables GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CARIDAD_ADMINS, DB_URL, DB_USERNAME y DB_PASSWORD. No carga archivos .env automáticamente.
5. Abre [la administración](http://localhost:3000/gestion) con el mismo nombre de host que registraste en Google. Elige Acceder con Google. La identidad debe tener correo verificado y autorización explícita. El menú de los visitantes nunca enlaza el panel.
6. Prueba primero con registros ficticios. Añade un editor en Equipo y comprueba con otra sesión que solo un administrador puede publicar, aprobar, rechazar o cambiar accesos. Para cerrar tu sesión de Cari-Dad usa Cerrar sesión. La sesión de Google es independiente.

Para recompilar tu código instala las herramientas del README y ejecuta desde la raíz con JDK 25 y Node 24.

```powershell
npm.cmd ci --prefix frontend-angular
npm.cmd run build --prefix frontend-angular
Push-Location backend-spring
.\mvnw.cmd package
Pop-Location
.\INICIAR-GESTION.ps1
```

El JAR de la demo es una compilación fija. El último comando sin -Jar utiliza la compilación local. Si cambias el puerto, ajusta también la URI registrada en Google. Para probar OAuth utiliza la aplicación servida por Spring en lugar del servidor de desarrollo de Angular.

## Quién puede hacer qué

- El administrador configura editores, revisa el historial de las últimas 100 acciones, resuelve reportes y publica o archiva contenidos. Los administradores iniciales se mantienen en CARIDAD_ADMINS y se leen al arrancar.
- Un editor puede leer reportes, pasarlos a revisión y preparar contenido sin publicar. Cuando se retira su permiso, la siguiente solicitud privada queda bloqueada.
- Un visitante puede confirmar el envío desde Reportes solo al estar configurada la gestión. Recibe un código de referencia. Los reportes siempre entran como pendientes y su texto queda interno incluso al aprobarlos. Este formulario básico no clasifica con IA ni despacha emergencias. Para el nuevo módulo consulta INCIDENCIAS.md.
- Las publicaciones nuevas se añaden al final de la sección correspondiente. Noticias aparece en Ayuda en regiones, Alertas en los avisos y Chatbot en Orientación. Son fichas de texto con región y fuente. Los catálogos originales, las imágenes, números bancarios, teléfonos, mapas e instrucciones de IA siguen en sus módulos. La gestión no mueve dinero.
- La API privada usa sesión y protección CSRF. El formulario público no necesita una cuenta. La sesión del servidor vence tras 25 minutos de inactividad. La vista privada se oculta 24 minutos después de su última carga de datos.

## Editar las fichas de Prevención

Con la aplicación compilada, PostgreSQL activo y sesión de administrador, abre **Gestión → Editar fichas de Prevención**. Elige una sección, abre una ficha o selecciona **Agregar ficha**. Indica entidad, título, enlace oficial HTTPS, periodo y fecha de revisión. **Guardar y publicar** actualiza la ficha pública en PostgreSQL.

El panel incluye contexto de El Niño, preparación y salud, avisos, mapas, mochila y cortes de dengue. Los avisos sincronizados de SENAMHI se editan en su fuente. Los planos ingresados desde el panel se publican como referencias documentales. Los cortes manuales admiten los distritos de la provincia de Trujillo y distinguen el valor cero de la falta de desglose. Los directorios de atención se consultan desde Contactos.

## Antes de desplegar

Valida el acceso real de Google y la persistencia en PostgreSQL. Configura HTTPS, cookies seguras, dominio, redirecciones y secretos en el servidor. Define límites de solicitudes y controles de abuso, aviso de privacidad, tiempo de conservación, copias de seguridad y un procedimiento de revisión de fuentes. El proyecto se entrega para desarrollo local. No uses información sensible durante las pruebas.

Referencias de integración de [Spring Security](https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html) y [Google OpenID Connect](https://developers.google.com/identity/openid-connect).



## Qué se guarda en la base

| Tabla | Contenido | Quién escribe |
|---|---|---|
| `cd_editors` | Correos de editores autorizados | Administradores |
| `cd_items` | Publicaciones de Gestión y reportes básicos | Equipo y formulario público |
| `cd_history` | Bitácora de cambios (últimos 100 en el panel) | Automático |
| `cd_posts`, `cd_replies` | Foro Comunidad: reportes con lugar aproximado (~1 km) y respuestas | Público; moderan administradores y editores |

Las tablas se crean solas al arrancar. `database/002_gestion_comunidad.sql` las describe y puede ejecutarse a mano. Sin PostgreSQL (modo `snapshot`) Comunidad funciona en modo demostración y guarda solo en el navegador.

### Persistencia de Prevención

| Datos | Dónde se guardan |
|---|---|
| Fichas de contexto, preparación, salud y mochila, con sus fuentes | PostgreSQL, en `contenido` y `fuente`. Las fichas editadas se conservan al iniciar y volver a cargar el catálogo. |
| Avisos del SENAMHI y último comunicado verificado del ENFEN | PostgreSQL, en `aviso` y `sincronizacion`. |
| Fechas, fuentes y ámbitos de los planos | PostgreSQL, en `capa_mapa`. Las imágenes y geometrías de referencia se distribuyen con el proyecto. |
| Cortes, acumulados y detalle de dengue, y catálogo UBIGEO | PostgreSQL, en `corte_dengue`, `dengue_semanal` y `distrito`. |
| Acuerdos marcados del plan familiar, artículos marcados y zona seleccionada | Las marcas se guardan en el navegador y se recuperan al volver al mismo sitio con el mismo perfil. La zona seleccionada se conserva en la sesión de la pestaña. |

Git publica el código y el catálogo inicial. Los cambios hechos desde Gestión y las copias de avisos residen en la base del entorno que los recibió. Para recuperarlos o trasladarlos, hace falta una copia de PostgreSQL.
