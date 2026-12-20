> Documento histórico. Las instrucciones vigentes están en [la guía de la v6.3](PANEL-V6.md). Se retiraron el registro privado y la consulta por código.

# Cari-Dad v4 · Reportes ciudadanos

## Ensayo de cinco minutos

Descomprime Cari-Dad-demo-v4.zip y ejecuta ABRIR-CARI-DAD.cmd con Java 21 o posterior. Cuando aparezca Tomcat started, usa una misma pestaña del navegador para todos los pasos.

1. Abre [Reportar incidencia](http://127.0.0.1:3014/reportes), escribe una descripción ficticia de al menos diez caracteres y pulsa un punto del mapa de Trujillo. También puedes probar la vista previa de fotos JPG o PNG, hasta cinco de 5 MB cada una.
2. Pulsa Simular reporte, conserva el código y elige Consultar estado del reporte. Para ir directamente a un ejemplo usa [PRUE BA23 4567](http://127.0.0.1:3014/seguimiento/PRUEBA234567).
3. En la misma pestaña abre [Gestión de prueba](http://127.0.0.1:3014/gestion?demo=1) y elige Abrir incidencias con mapa. También puedes entrar en [Revisión de incidencias](http://127.0.0.1:3014/gestion/incidencias).
4. Abre tu caso. Escribe un mensaje público y una nota interna distintos. Pulsa Tomar en revisión. Consulta el código en [Seguimiento](http://127.0.0.1:3014/seguimiento). Solo debe aparecer el mensaje público.

La demo usa registros ficticios de la pestaña y conserva los últimos cinco ejemplos más el caso inicial. Al cerrarla se pierde la simulación. Las fotos solo se previsualizan. El mapa y la búsqueda de lugares utilizan servicios externos. No escribas datos privados. No se despacha ayuda ni se ejecuta IA en la demo.

## Distribución del trabajo

- El equipo de diseño mantiene la cabecera de Cari-Dad y los estilos de frontend-angular/src/incidencias.css. El código Angular aportado está adaptado en frontend-angular/src/app/incidencias.
- El equipo de reportes conserva el servicio Spring Boot y sus pruebas en servicio-incidencias/backend-spring. Su esquema y migraciones están en servicio-incidencias/database. Los documentos originales de ese directorio describen la aplicación independiente. Para la integración prevalece esta guía.
- Cari-Dad sirve la página y deriva las solicitudes a través de IncidenciasApi.java. El acceso a fotos, ubicación exacta, historial y revisión de este módulo requiere una cuenta administradora autorizada. Los editores conservan sus permisos en la bandeja básica. La clave de enlace no se pide en el navegador.
- La bandeja básica y sus indicadores pertenecen al formulario sin mapa en /reportes/basico. La bandeja con mapa tiene sus propios filtros y conteos. Los códigos anteriores de la bandeja básica no sirven para el nuevo seguimiento de 12 caracteres.
- El servicio ofrece clasificación con Qwen, similitud con BGE-M3 y búsqueda por distancia y tiempo. El equipo debe revisar sus sugerencias. Este aporte no incorpora un chatbot generativo.

## Conectar los servicios del equipo

La demo no necesita estas herramientas. Para trabajar con persistencia usa JDK 25, Node 24, PostgreSQL con PostGIS, Google OAuth y Ollama local. Mantén las claves fuera del repositorio y de los mensajes del grupo.

1. Prepara la base de Cari-Dad y el cliente de Google según ADMINISTRACION.md. Utiliza otra base para incidencias. El iniciador espera por defecto jdbc:postgresql://127.0.0.1:5432/meteoro_ia. Puedes cambiarlo con INCIDENCIAS_DB_URL.
2. En una base de incidencias nueva habilita PostGIS, aplica servicio-incidencias/database/schema.sql y luego database/migrations/004_persistent_ai_jobs.sql dentro del mismo directorio de servicio. El esquema ya incluye los cambios 002 y 003. Si estás usando una base anterior, comprueba la copia de seguridad y aplica solo las migraciones que falten, en orden. La migración 004 crea la cola necesaria para guardar los reportes.
3. Para el análisis local, prepara Ollama en el puerto 11434 con los modelos qwen3:4b y bge-m3. La descarga de modelos es independiente del proyecto.
4. Abre dos terminales en la raíz del proyecto editable. En la primera ejecuta **.\INICIAR-INCIDENCIAS.ps1**. El script compila el servicio si falta el JAR, pide las credenciales de la base de incidencias y una clave privada de enlace. Usa un secreto aleatorio nuevo para el equipo. El servicio queda en 127.0.0.1:8080.
5. En la segunda ejecuta **.\INICIAR-GESTION.ps1 -ConIncidencias -Jar '..\Cari-Dad-demo-v4\Cari-Dad.jar'** con ambas carpetas descomprimidas una junto a otra. Introduce la misma clave de enlace y los datos de Google y de la base principal. Para probar tus cambios recompila primero la aplicación como indica ADMINISTRACION.md y omite -Jar. Abre http://localhost:3000/gestion con el mismo host registrado en Google.
6. Sin la clave de enlace, la gestión configurada sigue usando la bandeja básica. Si se configura la clave pero el servicio de incidencias se apaga, el envío avanzado fallará. No se redirige automáticamente un reporte fallido a otra bandeja. El borrador se mantiene en la pestaña.

Los dos procesos se detienen con Ctrl+C. Para recompilar el servicio tras editarlo, ejecuta desde backend-spring de la raíz **.\mvnw.cmd -f ..\servicio-incidencias\backend-spring\pom.xml package** con JDK 25.

## Alcance de las pruebas

Pasaron 28 pruebas de Angular, 16 de Spring en Cari-Dad y 42 del servicio aportado. Se omitió la prueba de migración de PostgreSQL. Se comprobó la comunicación entre servidores con un servicio simulado, incluidas las rutas de imágenes, seguimiento, permisos y revisión. En el navegador se ensayó la creación, consulta y revisión de un caso ficticio. La compilación conserva un aviso de tamaño del CSS del panel general.

Queda validar juntos Google real, las dos bases, el almacenamiento de fotos y los modelos de Ollama. Antes de abrir el sistema al público, revisar la conservación de imágenes y ubicaciones, los permisos, la protección de los códigos y los límites de uso. El servicio recibe el tráfico desde el servidor local y su límite de solicitudes por IP se comparte entre usuarios. Ajustarlo y probar la capacidad antes de un despliegue.
