/* Cari-Dad · funciona con poca conexión.
 * - Páginas: red primero; si no hay red, la última copia o la portada de la app.
 * - Archivos de la app y fotos: se guardan al usarlos y se sirven rápido.
 * - Datos públicos de prevención y Comunidad: red primero, con copia de respaldo.
 * - Nunca guarda sesión, administración, datos personales ni envíos (POST).
 */
const BUILD = "__BUILD__";
const VERSION = `caridad-${BUILD}`;
// Lista de archivos de la compilación; la completa scripts/build-offline.mjs.
const PRECACHE = /*__PRECACHE__*/[];
const SHELL = `${VERSION}-shell`;
const FILES = `${VERSION}-files`;
const DATA = `${VERSION}-data`;
const TILES = `${VERSION}-tiles`;
const MAX_TILES = 250;

// Solo estos datos públicos se guardan para uso sin conexión.
const PUBLIC_API = /^\/api\/(v1\/prevencion\/)?(guias|mochila|centros|contexto|territorios|avisos|mapas|dengue|cortes|enfen|geometria|config|publicaciones|catalogo|alertas-emergencia|portada|limites-distritales-inei-2024|comunidad\/posts)(\/|$|\?)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => Promise.allSettled(["/", "/manifest.webmanifest", ...PRECACHE].map((u) => c.add(u))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function put(name, request, response) {
  if (!response || (!response.ok && response.type !== "opaque")) return response;
  const cache = await caches.open(name);
  await cache.put(request, response.clone());
  return response;
}

async function trimTiles() {
  const cache = await caches.open(TILES);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url); if(/^\/(admin|gestion|oauth2|login|api\/gestion)/.test(url.pathname))return;
  // Las pantallas de administración siempre piden datos frescos a la red.
  try{if(/^\/(admin|gestion)/.test(new URL(req.referrer||"/",self.location.origin).pathname))return}catch(e){}

  // Mapa base de OpenStreetMap: se guardan los cuadros ya vistos.
  if (/^[a-c]\.tile\.openstreetmap\.org$/.test(url.hostname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req)
            .then((res) => put(TILES, req, res).then((r) => (trimTiles(), r)))
            .catch(() => Response.error()),
      ),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Datos: solo la lista pública; todo lo demás va directo a la red.
  if (url.pathname.startsWith("/api/")) {
    if (!PUBLIC_API.test(url.pathname)) return;
    event.respondWith(
      fetch(req)
        .then((res) => put(DATA, req, res))
        .catch(() =>
          caches.match(req).then(
            (hit) =>
              hit ||
              new Response(JSON.stringify({ rows: [], offline: true }), {
                status: 503,
                headers: { "Content-Type": "application/json" },
              }),
          ),
        ),
    );
    return;
  }

  // Páginas.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => put(SHELL, req, res))
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  // Archivos de la app, estilos, fuentes e imágenes: primero la copia guardada.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((res) => put(FILES, req, res))
          .catch(() => Response.error()),
    ),
  );
});
