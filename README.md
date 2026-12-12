# Cari-Dad

**Versión 4 · Proyecto académico sobre el fenómeno El Niño en el Perú**

Cari-Dad reúne guías de prevención, contactos de emergencia e información sobre cómo ayudar a las familias afectadas por las lluvias. También permite registrar una incidencia en un mapa y consultar su estado con un código. El equipo dispone de un panel de revisión separado de la web pública.

**Para la primera revisión, usa datos ficticios.** La demostración funciona sin cuentas de Google, PostgreSQL ni modelos de IA. No envía avisos a autoridades, no gestiona pagos y no sustituye a un servicio de emergencias.

## Elige cómo revisar el proyecto

| Si quieres… | Necesitas | Abre en el navegador |
|---|---|---|
| Probar la página sin compilar | El archivo separado `Cari-Dad-demo-v4.zip` y Java 21 o superior | [Demo en el puerto 3014](http://127.0.0.1:3014/) |
| Revisar y modificar el código | Este repositorio, VS Code, Node.js 24.15 o posterior de la rama 24 con npm y JDK 25 | [Proyecto en el puerto 3000](http://localhost:3000/) |

Los enlaces locales funcionan después de iniciar la aplicación en tu propia computadora. Las instrucciones siguientes están pensadas para Windows.

## Opción 1 · Probar la demo

1. Descarga `Cari-Dad-demo-v4.zip` si el equipo lo compartió por separado o lo adjuntó en **Releases**. El ZIP del código fuente es distinto.
2. Extrae la carpeta completa. Mantén `Cari-Dad.jar` y `ABRIR-CARI-DAD.cmd` juntos.
3. Ejecuta `ABRIR-CARI-DAD.cmd`. Espera a que aparezca `Tomcat started` y deja la terminal abierta.
4. Entra en [http://127.0.0.1:3014/](http://127.0.0.1:3014/). Para detener la demo, pulsa **Ctrl+C** en la terminal.

Si solo tienes el repositorio, sigue la opción 2. También inicia la aplicación con datos de prueba.

## Opción 2 · Abrir el código en Visual Studio Code

1. Clona el repositorio o elige **Code → Download ZIP** y extrae el contenido en una ruta corta, por ejemplo `C:\Proyectos\Cari-Dad`.
2. En VS Code, selecciona **Archivo → Abrir carpeta**. Elige la carpeta que contiene `INICIAR-CARIDAD.ps1`, `frontend-angular` y `backend-spring`.
3. En **Terminal → Nueva terminal**, selecciona PowerShell. Comprueba las instalaciones con estos comandos.

```powershell
node --version
npm.cmd --version
java --version
javac --version
```

4. Desde esa misma carpeta, inicia el proyecto.

```powershell
.\INICIAR-CARIDAD.ps1
```

5. Espera a que aparezca `Tomcat started` y abre [http://localhost:3000/](http://localhost:3000/). La primera ejecución necesita internet para descargar las dependencias de Angular y Maven. Para detener la aplicación pulsa **Ctrl+C**.

**Para editar el diseño**, mantén la primera terminal abierta. Abre otra en la raíz del proyecto y ejecuta lo siguiente.

```powershell
cd frontend-angular
npm.cmd start
```

Abre [http://localhost:4200/](http://localhost:4200/) para ver los cambios de Angular mientras editas. Las consultas de esta vista se dirigen al servidor del puerto 3000. Live Server por sí solo no ejecuta el proyecto.

## Recorrido de prueba en una sola pestaña

Usa las rutas de la tabla después de la dirección base elegida. Por ejemplo, abre [Reportes en la demo](http://127.0.0.1:3014/reportes) o [Reportes desde el código](http://localhost:3000/reportes). Mantén el mismo puerto y la misma pestaña durante el recorrido.

| Paso | Ruta | Resultado esperado |
|---|---|---|
| 1. Registrar | `/reportes` | Escribe un ejemplo de al menos 10 caracteres, marca un punto del mapa y pulsa **Simular reporte**. Guarda el código de 12 caracteres. |
| 2. Consultar | `/seguimiento` | Introduce tu código. Si prefieres un ejemplo ya creado, usa `PRUE BA23 4567`. |
| 3. Revisar | `/gestion?demo=1` | Entra en **Abrir incidencias con mapa** y busca el caso por su código. También puedes ir directamente a `/gestion/incidencias`. |
| 4. Actualizar | `/gestion/incidencias` | Escribe un mensaje público y una nota interna diferentes. Pulsa **Tomar en revisión**. |
| 5. Verificar | `/seguimiento` | El estado debe cambiar a **En revisión**. Debe aparecer el mensaje público y permanecer oculta la nota interna. |

En la simulación, los casos con mapa se conservan en la pestaña. Las fotos solo se previsualizan. El formulario básico de `/reportes/basico` tiene su propia bandeja y no genera el código de seguimiento del mapa.

## Otros módulos

- **Prevención** (`/prevencion`). Preparación familiar, mochila, avisos, mapas y dengue. La demo incluye avisos guardados, planos históricos y estadísticas simuladas.
- **Donaciones y ayuda regional** (`/donaciones` y `/actualidad`). Enlaces a organizaciones, códigos QR, calculadora ilustrativa y noticias con sus fuentes.
- **Contactos** (`/contactos`). Líneas nacionales, mapa piloto de Trujillo y tarjeta SOS. Los datos locales pendientes de confirmación son ejemplos.
- **Orientación** (`/asistente`). Respuestas predefinidas. El chatbot generativo sigue pendiente.

## Dónde trabaja cada integrante

| Área | Archivos principales |
|---|---|
| Diseño y navegación | `frontend-angular/src/caridad.css`, `frontend-angular/src/app/app.html` y `frontend-angular/src/app/features/home/` |
| Administración | `frontend-angular/src/app/features/admin/` y las clases `Gestion*.java` en `backend-spring/` |
| Prevención | `frontend-angular/src/app/pages/`, `frontend-angular/src/app/pages.ts` y `backend-spring/` |
| Donaciones y contactos | `frontend-angular/src/app/features/donations/` y `frontend-angular/src/app/features/contacts/` |
| Reportes, seguimiento e IA | `frontend-angular/src/app/incidencias/`, `frontend-angular/src/incidencias.css` y `servicio-incidencias/` |
| Chatbot | `frontend-angular/src/app/features/assistant/` |

## Servicios reales y trabajo en equipo

El acceso real por Google y el almacenamiento en PostgreSQL requieren configuración. El módulo avanzado añade PostGIS y Ollama para clasificar incidencias y buscar casos similares. Estas conexiones todavía requieren una prueba conjunta con servicios reales.

- [Configurar administración, cuentas y permisos](docs/ADMINISTRACION.md)
- [Configurar reportes, fotografías, PostGIS y Ollama](docs/INCIDENCIAS.md)
- [Consultar las fuentes del proyecto](docs/FUENTES.md)

Antes de modificar un módulo, crea una rama y acuerda con el equipo qué archivos tocarás. Para comunicar un fallo, indica la ruta, los pasos, qué esperabas y qué ocurrió. Evita compartir contraseñas, archivos `.env`, fotografías personales o ubicaciones reales en el repositorio, los reportes de errores y las capturas.

