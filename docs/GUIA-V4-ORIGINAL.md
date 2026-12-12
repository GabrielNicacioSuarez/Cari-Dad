# Cari-Dad v4
**[Nuevo módulo de incidencias, mapa y seguimiento](INCIDENCIAS.md)** · [Probar reportes](http://127.0.0.1:3014/reportes)

**[Guía para probar el panel y activar Google](ADMINISTRACION.md)** · Prueba local en http://127.0.0.1:3014/gestion?demo=1 con el paquete de demostración.

Proyecto de diseño e integración para ayudar, informar y orientar ante El Niño y las lluvias en Perú. Esta entrega utiliza el primer diseño elegido: fondo claro, terracota, verde, títulos editoriales y fotografías documentadas. Conserva Angular y Spring Boot del proyecto de prevención recibido.

## Vista rápida en Windows

La carpeta separada Cari-Dad-demo-v4 contiene ABRIR-CARI-DAD.cmd y Cari-Dad.jar. Con Java 21 o superior ejecuta el CMD y abre http://127.0.0.1:3014/. Es una compilación fija con datos de prueba. Para ver tus propios cambios usa los pasos siguientes.

## Empieza aquí

**Visual Studio Code es suficiente.** Abre esta carpeta completa con Archivo > Abrir carpeta, no solamente un HTML. Angular necesita compilarse y Spring ejecuta la API; Live Server no sustituye estos procesos.

Requisitos de la base recibida, conservados para compatibilidad:

- Node.js 24.15 o posterior de la rama 24 (con npm). También admite las otras versiones compatibles indicadas en la guía original de M2.
- JDK 25 para Spring Boot. Java 8 y JDK 21 no compilan el objetivo Java 25 de este proyecto.
- Internet para la primera descarga de dependencias, las fotografías y los enlaces oficiales.
- PostgreSQL 18/19 solo si el equipo utiliza el modo con base de datos. **No es necesario para revisar el diseño y el piloto en modo demostración.**

Extensiones sugeridas en `.vscode/extensions.json`: Angular Language Service, Extension Pack for Java y Spring Boot Extension Pack. No están instaladas automáticamente.

1. Descomprime el ZIP en una carpeta y ábrela en VS Code.
2. Abre Terminal > Nueva terminal (PowerShell).
3. Ejecuta:

```powershell
.\INICIAR-CARIDAD.ps1
```

4. Espera a que aparezca `Tomcat started on port 3000`.
5. Abre **http://localhost:3000/**. La portada es Cari-Dad; prevención está en `/prevencion`.
6. Detén la aplicación con Ctrl+C.

Si PowerShell bloquea el script local, puedes ejecutarlo para esa invocación con `powershell -ExecutionPolicy Bypass -File .\INICIAR-CARIDAD.ps1`; esto no cambia la política global. Revisa el código del script antes de ejecutarlo.

El iniciador compila Angular y Spring. Por defecto usa `snapshot`, los datos de demostración del módulo recibido: no crea PostgreSQL y no sincroniza avisos actuales. La primera ejecución tarda más por las descargas. Si el puerto está ocupado: `.\INICIAR-CARIDAD.ps1 -WebPort 3001` y abre `http://localhost:3001/`.

## Para trabajar solo en tu diseño

Mantén la aplicación anterior funcionando. En otra terminal:

```powershell
cd frontend-angular
npm.cmd start
```

Abre **http://localhost:4200/**. Los cambios de HTML, TypeScript y CSS se recargan automáticamente. El proxy apunta al backend del puerto 3000; si cambiaste ese puerto, ajusta `frontend-angular/proxy.conf.json`.

También puedes ejecutar Angular sin backend para editar la portada y los módulos editoriales; las consultas del módulo de prevención mostrarán un estado de error hasta iniciar Spring.

## Archivos que editarás normalmente

| Qué cambiar | Archivo o carpeta |
| --- | --- |
| Colores, tipografías y diseño adaptable | `frontend-angular/src/caridad.css` |
| Cabecera, navegación y pie compartidos | `frontend-angular/src/app/app.html` |
| Texto y composición de la portada | `frontend-angular/src/app/features/home/home.html` |
| Noticias, regiones, fotos y créditos | `frontend-angular/src/app/content/editorial.ts` |
| Rutas y entradas de los módulos | `frontend-angular/src/app/app.routes.ts` |
| Organización del equipo | `docs/INTEGRACION-EQUIPO.md` |
| Boceto interno de administración | `docs/administracion-boceto.html` |

No hace falta cambiar el diseño en cada página: los colores están centralizados en las variables de `caridad.css`. Los estilos originales de M2 se mantienen en `styles.css` y la capa Cari-Dad se aplica después.

## Funciones y estado real

| Parte | Entrega actual |
| --- | --- |
| Diseño | Portada Cari-Dad, navegación adaptable, tema claro/oscuro, tarjetas y fuentes. |
| Prevención | Módulo recibido integrado: preparación, avisos, mapas, mochila y salud. Conserva sus límites y datos de prueba. |
| Donaciones y contactos | Cuatro portales, QR, simulador, mapa piloto, comparación local, líneas nacionales y tarjeta SOS. Sin cobros ni almacenamiento de dinero. |
| Ayuda en regiones | Selección de noticias con filtro por departamento y tipo. No es un monitoreo en tiempo real ni cubre todas las emergencias. |
| Reportes | Formulario básico y módulo avanzado con mapa, fotos, seguimiento y revisión. La IA de incidencias requiere Ollama. |
| Chatbot | Orientador con opciones predefinidas. La IA real queda para el módulo del compañero. |
| Administración | /gestion con Google y PostgreSQL. Roles, historial, reportes, edición y publicación. |

Los contratos propuestos para conectar los módulos están en `src/app/core/integration-contracts.ts`. La guía del equipo explica las carpetas y los permisos y límites del sistema.

## Con base PostgreSQL y avisos sincronizados

Cuando el equipo tenga el entorno correspondiente:

```powershell
.\INICIAR-CARIDAD.ps1 -ConBaseDeDatos
```

Este modo usa el lanzador original de M2, inicia su clúster local y activa la sincronización configurada. Es un entorno académico local; no desplegar su configuración de autenticación local de confianza en producción. Para usar un PostgreSQL existente con credenciales propias, consulta `docs/README-M2-ORIGINAL.md`.

## Fuentes e imágenes

La selección editorial se revisó el **11 de diciembre de 2026**, usando publicaciones de Save the Children Perú, ACNUR, INDECI, MIMP, El Peruano y Cáritas. Cada ficha tiene fecha, entidad y enlace. Las acciones son de esas entidades y no se presentan como realizadas por Cari-Dad.

Las fotografías se enlazan desde sus sitios y requieren internet. Si dejan de cargar, aparece un mensaje con el enlace de origen. La foto del MIMP es archivo de febrero de 2026 y la de Cáritas corresponde al FEN 2017. Confirmar permisos de reproducción antes de una publicación externa; los créditos no sustituyen una licencia.

M2 conserva su catálogo INEI 2022, piloto Trujillo, planos históricos y estadísticas sintéticas de dengue. No se reemplazaron por cifras inventadas ni se extendieron mapas a zonas sin datos.

## Comprobar cambios

```powershell
npm.cmd test --prefix frontend-angular
npm.cmd run build --prefix frontend-angular
cd backend-spring
.\mvnw.cmd test
```

Compila Angular antes de los tests de integración de rutas de Spring, porque estos verifican el HTML que Spring sirve. El estado de las comprobaciones de esta entrega está en `docs/VERIFICACION-CARIDAD.md`.

## Versiones y trabajo grupal

La documentación del módulo original se conserva en `docs/README-M2-ORIGINAL.md`. El ZIP original y los bocetos anteriores no se modificaron. Mantengan una rama por módulo y revisen cambios antes de unirlos. No incluyan `node_modules`, contraseñas, `.runtime`, `target` o archivos `.env` personales en Git.

Referencias de herramientas: [VS Code con Spring Boot](https://code.visualstudio.com/docs/java/java-spring-boot), [Node.js](https://nodejs.org/), [JDK Temurin](https://adoptium.net/). No es necesario cambiar a otro editor; un compañero puede abrir el backend con su IDE preferido sin cambiar la estructura del proyecto.


