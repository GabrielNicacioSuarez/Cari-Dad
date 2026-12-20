> Documento histórico. Las instrucciones vigentes están en [la guía de la v6.3](PANEL-V6.md). Se retiraron el registro privado y la consulta por código.

# Cari-Dad v4
Consulta [INCIDENCIAS.md](INCIDENCIAS.md) para la integración de reportes con mapa y las verificaciones de la v4. Las notas siguientes corresponden a la versión anterior y a su formulario básico.

# Administración v3 · 12/12/2026

Pasaron 6 pruebas Angular y 15 de Spring. Se omitió la migración de PostgreSQL al no existir una base de prueba configurada. Spring usó H2 temporal y usuarios OIDC simulados para comprobar autorización, denegación, acceso de editores, retirada de permisos, CSRF, privacidad de reportes y publicación. Se comprobó la redirección a Google sin iniciar sesión en una cuenta real.

En la demo local se comprobó el acceso cerrado en /gestion y el cambio de estado con actualización de indicadores e historial en /gestion?demo=1. Queda probar Google y PostgreSQL reales. Angular avisó de que el CSS del panel ocupa 4,75 kB frente a una advertencia de 4 kB, dentro del límite de 8 kB.

## Historial de la v2

# Verificación local · 12/12/2026

Angular compiló la aplicación y generó los recursos de prevención para uso sin conexión. Pasaron las seis pruebas, incluidas comparación de números, simulación, distancias y contenido del QR GPS.

Spring Boot se empaquetó con JDK 25 y objetivo Java 21 para la demo (-Djava.version=21). Pasaron 13 pruebas y se omitió la migración que requiere PostgreSQL. Las pruebas incluyen rutas directas y compatibilidad de la API. Se conserva Java 25 como objetivo habitual del código fuente.

En el navegador se revisaron la portada, la página de donaciones, el mensaje de número desconocido, la lista de acopio y la navegación a contactos. No se hicieron pagos, llamadas, envíos por WhatsApp, pruebas físicas con GPS ni escaneos de QR en teléfonos. Antes de publicar se debe validar el directorio, probar accesibilidad, permisos de fotos, tarjetas y funciones del dispositivo en campo. Los avisos de la demo no se sincronizan en directo.

