# READMECHAT · Integración de **Solare** (n8n + Angular)

## 1. ¿Es posible que el chatbot mejore la navegación y "maneje" la página para usuarios nuevos y adultos mayores?

**Sí, totalmente.** En esta actualización se implementó **Solare** conectado a tu webhook de n8n (`https://jaxsuah026.app.n8n.cloud/webhook/70dcd0d0-1d37-48d8-951e-678224468b79/chat`) con un sistema de **navegación guiada y accesible**:

- **Botones grandes de acceso directo (`[[NAV:/ruta|Texto]]`):** Cuando Solare explica algo (por ejemplo, donar por Yape, ver Comunidad en el mapa o llamar al 105), el chat convierte esas etiquetas en botones grandes dentro de la conversación para que el usuario toque una sola vez e ingrese a la sección.
- **Navegación automática (`[[AUTO_NAV:/ruta]]`):** Si el usuario escribe o dice *"llévame a donaciones"*, *"ábreme comunidad"* o *"muéstrame la mochila"*, Solare cambia la vista de Angular automáticamente (`Router.navigateByUrl`), enfoca el contenido principal y muestra un aviso breve indicando a dónde lo llevó.
- **Accesibilidad pensada para adultos mayores:**
  - Botón **`A+`** para agrandar la letra y los botones del chat (se guarda en el navegador).
  - Botón **`🔊 Escuchar`** en cada respuesta y modo **`Voz`** automático para leer en voz alta en español de Perú (`es-PE`).
  - Botón **`🎤` (micrófono)** para dictar la consulta hablando en lugar de escribir.
  - **6 botones rápidos** al abrir el chat (*Emergencia*, *Donar / Yape*, *Reportes en mapa*, *Mochila*, *Lluvias y dengue*, *Ayuda para navegar*).
  - **Respaldo sin conexión:** Si n8n está apagado o falla el internet, Solare responde con información básica verificada (105, 116, 106, 115, Yape de Cáritas `996 379 390`, Comunidad en el mapa y accesos directos) para nunca dejar colgado al usuario.

---

## 2. Qué se modificó en el proyecto Angular (y tu `.git` sigue intacto)

La carpeta `.git` del proyecto se conservó **intacta**. No se tocó el backend ni se eliminó ningún archivo previo. Los cambios en `frontend-angular/` son:

1. **`src/app/core/solare.service.ts` (nuevo):**
   - Conecta por `POST` al webhook de n8n enviando `{ action: "sendMessage", sessionId, chatInput }`.
   - Mantiene la sesión (`sessionId`) en `localStorage` para que la *Memoria simple* de n8n recuerde la conversación.
   - Interpreta `[[NAV:...]]` y `[[AUTO_NAV:...]]` para manejar las rutas de Angular, dirigiendo los reportes ciudadanos a **`/comunidad`** (*Comunidad: reportes en el mapa*).
   - Incluye lectura en voz alta, dictado por voz, modo letra grande y respaldo offline.
2. **`src/app/shared/solare-widget.ts` (nuevo):**
   - Widget flotante disponible en toda la web (reemplaza el antiguo enlace fijo `¿Te orientamos?`).
3. **`src/app/features/assistant/assistant.ts` (actualizado):**
   - La ruta `/asistente` ahora muestra la vista completa de **Solare** compartiendo la misma conversación del widget flotante, más tarjetas grandes de ayuda rápida (incluyendo *Comunidad: reportes en el mapa*).
4. **`src/app/app.ts`, `src/app/app.html` y `src/app/app.routes.ts` (actualizados):**
   - Registran `<app-solare-widget />` y actualizan el título y enlace del pie de página a *Asistente Solare*.
5. **`src/caridad.css` (actualizado):**
   - Añade los estilos de Solare usando exactamente la paleta y tipografía de Cari-Dad (`--cd-green`, `--river`, `--paper`, `--surface`, `--cd-serif`), compatible con modo claro y modo oscuro.
6. **`PROMPT_SISTEMA_SOLARE_N8N.txt` (nuevo en la raíz):**
   - Prompt listo para copiar y pegar en el **Mensaje del sistema** de tu nodo *Agente de IA* en n8n (actualizado con `/comunidad` en lugar de `/reportes`).

---

## 3. Qué debes hacer en n8n (paso a paso)

1. Abre tu flujo en n8n y haz doble clic en el nodo **Agente de IA** (*AI Agent*).
2. En **Options / Opciones -> System Message (Mensaje del sistema)**, pega todo el contenido del archivo **`PROMPT_SISTEMA_SOLARE_N8N.txt`**.
3. Haz doble clic en el nodo **Cuando se recibe un mensaje de chat** (*Chat Trigger*):
   - Verifica que el **Modo** permita llamadas externas / webhook (`Hosted Chat` o `Embedded Chat`, según tu versión de n8n).
   - En **Allowed Origins (CORS)**, agrega `http://localhost:4200` (para tus pruebas en VS Code) y el dominio donde publiques la web (o `*` mientras haces pruebas).
   - Asegúrate de que el workflow esté **Publicado / Activo** (botón **Publicar** arriba a la derecha).
4. En el nodo **Memoria simple**, deja un tamaño de ventana cómodo (por ejemplo `10` mensajes).

---

## 4. Cómo ejecutar el proyecto en tu PC (sin errores de proxy)

Para que tanto Angular como `/api/*` funcionen juntos, inicia desde la carpeta raíz `Cari-Dad`:

```powershell
.\INICIAR-CARIDAD.ps1
```

O si prefieres correr frontend y backend por separado:
- Terminal 1 (backend en puerto `3000`):
  ```powershell
  cd backend-spring
  .\mvnw.cmd spring-boot:run
  ```
- Terminal 2 (frontend en puerto `4200`):
  ```powershell
  cd frontend-angular
  npm install
  npm start
  ```

---

## 5. Nota sobre MySQL y Spring Boot
- **Solare** se comunica directamente desde Angular con el webhook de **n8n**, por lo que **no requiere cambios en MySQL ni en Spring Boot** para funcionar.
- Si más adelante deseas que Solare consulte datos vivos de tu base de datos MySQL, solo agrega en n8n una herramienta **HTTP Request** apuntando a los endpoints de tu backend Spring Boot.
