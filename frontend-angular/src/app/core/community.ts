import { Injectable, computed, signal } from "@angular/core";

export type CategoryId =
  | "electricidad"
  | "agua"
  | "inundacion"
  | "deslizamiento"
  | "vias"
  | "dengue"
  | "otros";

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  glyph: string;
  color: string;
  words: string[];
}

/** Catálogo único: leyenda del mapa, marcadores, filtros y clasificación local. */
export const CATEGORIES: CategoryInfo[] = [
  { id: "electricidad", label: "Electricidad", glyph: "⚡", color: "#c98a00",
    words: ["luz", "electric", "apagon", "poste", "cable", "transformador", "sin energia"] },
  { id: "agua", label: "Agua y desagüe", glyph: "💧", color: "#1f77b4",
    words: ["agua", "desague", "tuberia", "buzon", "alcantarilla", "potable", "colapso"] },
  { id: "inundacion", label: "Inundación", glyph: "🌊", color: "#2a5db0",
    words: ["inundacion", "inundado", "desborde", "desbord", "rio crecido", "anegado"] },
  { id: "deslizamiento", label: "Huaico o derrumbe", glyph: "⛰️", color: "#8a5a2b",
    words: ["huaico", "deslizamiento", "derrumbe", "aluvion", "cerro", "talud", "rocas"] },
  { id: "vias", label: "Vías y puentes", glyph: "🚧", color: "#6b4fa0",
    words: ["carretera", "puente", "pista", "trocha", "transito", "bloqueada", "camino"] },
  { id: "dengue", label: "Dengue y salud", glyph: "🦟", color: "#b23a48",
    words: ["dengue", "zancudo", "mosquito", "fiebre", "criadero", "fumigacion", "larvas"] },
  { id: "otros", label: "Otros", glyph: "📍", color: "#566a60", words: [] },
];

export const categoryOf = (id: string): CategoryInfo =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();

/** Misma idea que el servidor: gana la categoría con más palabras clave. */
export function classifyByRules(text: string): CategoryId {
  const t = plain(text);
  let best: CategoryId = "otros";
  let top = 0;
  for (const c of CATEGORIES) {
    const n = c.words.filter((w) => t.includes(w)).length;
    if (n > top) {
      top = n;
      best = c.id;
    }
  }
  return best;
}

export const FLAG_LABELS: Record<string, string> = {
  telefono: "contiene un teléfono",
  correo: "contiene un correo",
  enlace: "contiene un enlace",
  direccion: "parece una dirección exacta",
  ofensivo: "lenguaje ofensivo",
  riesgo: "posible rumor o incitación (IA)",
};
export const flagsOf = (csv?: string): string[] => (csv ?? "").split(",").filter(Boolean);

/** Mismas reglas que el servidor, para el modo demostración. */
export function reviewText(text: string): { flags: string[]; held: boolean } {
  const t = plain(text);
  const flags: string[] = [];
  if (/(?<!\d)(\+?51[\s-]?)?9\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?!\d)/.test(text)) flags.push("telefono");
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text)) flags.push("correo");
  if (/(https?:\/\/|www\.)\S+/i.test(text)) flags.push("enlace");
  if (/\b(av\.?|avenida|jr\.?|jiron|calle|psje\.?|pasaje|mz\.?|manzana)\s+[a-z0-9 .]{2,40}?\s*(n[°ºo.]?\s*|lote\s*|lt\.?\s*)?\d{2,5}\b/.test(t)) flags.push("direccion");
  if (["idiota", "estupido", "imbecil", "mierda", "puta", "conchatumadre", "maldito"].some((w) => t.includes(w))) flags.push("ofensivo");
  return { flags, held: flags.some((f) => f !== "enlace") };
}

export interface Reply {
  id: string;
  alias: string;
  body: string;
  created: number;
  status?: string;
  flags?: string;
}
export interface Post {
  id: string;
  category: CategoryId;
  title: string;
  body: string;
  alias: string;
  place: string;
  lat: number;
  lng: number;
  status: string;
  created: number;
  ai_source?: string;
  flags?: string;
  replies: Reply[];
  example?: boolean;
}
export interface NewPost {
  category: CategoryId | "";
  title: string;
  body: string;
  alias: string;
  place: string;
  lat: number;
  lng: number;
}

export interface Filters {
  categories: Set<CategoryId>;
  from: string; // yyyy-mm-dd
  to: string;
  q: string;
}

const DAY = 86_400_000;
const limaDay = (iso: string, end: boolean) =>
  Date.parse(iso + "T00:00:00-05:00") + (end ? DAY - 1 : 0);

const STOP = new Set(["que", "los", "las", "una", "uno", "del", "con", "por", "sin", "hay", "mas", "muy", "como", "para", "tengo", "esta", "estan"]);

/** Palabras de una búsqueda ampliadas con las de su categoría: «luz» también encuentra «apagón» o «poste». */
function expandTerm(term: string): string[] {
  const group = CATEGORIES.find((c) => c.words.some((w) => w.startsWith(term) || term.startsWith(w)));
  return group ? [term, ...group.words] : [term];
}

/** Búsqueda por significado aproximado: cada palabra debe aparecer, o una equivalente de su tema. */
export function matchesQuery(text: string, query: string): boolean {
  const terms = plain(query).split(/[^a-z0-9ñ]+/).filter((t) => t.length > 2 && !STOP.has(t));
  if (!terms.length) return true;
  const t = plain(text);
  return terms.every((term) => expandTerm(term).some((w) => t.includes(w)));
}

/** Reportes parecidos y recientes cerca de lo que alguien va a publicar. */
export function findSimilar(
  draft: { title: string; body: string; lat: number; lng: number },
  posts: Post[],
  now = Date.now(),
): Post[] {
  const mine = classifyByRules(`${draft.title}. ${draft.body}`);
  const words = new Set(plain(`${draft.title} ${draft.body}`).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3 && !STOP.has(w)));
  return posts
    .filter((p) => p.status !== "Oculto" && !p.example && now - p.created < 7 * DAY)
    .filter((p) => Math.hypot(p.lat - draft.lat, p.lng - draft.lng) <= 0.1)
    .map((p) => {
      const theirs = new Set(plain(`${p.title} ${p.body}`).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3));
      const shared = [...words].filter((w) => theirs.has(w)).length;
      return { p, score: shared + (p.category === mine && mine !== "otros" ? 2 : 0) };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score || b.p.created - a.p.created)
    .slice(0, 3)
    .map((x) => x.p);
}

/** Filtro compartido por el modo servidor y el modo demostración. */
export function applyFilters(posts: Post[], f: Filters): Post[] {
  const from = f.from ? limaDay(f.from, false) : -Infinity;
  const to = f.to ? limaDay(f.to, true) : Infinity;
  return posts
    .filter((p) => f.categories.has(p.category))
    .filter((p) => p.created >= from && p.created <= to)
    .filter((p) => matchesQuery(`${p.title} ${p.body} ${p.place}`, f.q))
    .sort((a, b) => b.created - a.created);
}

/** Resumen de respaldo sin IA: cuenta por tipo y menciona el más reciente. */
export function localSummary(posts: Post[]): string {
  if (!posts.length) return "No hay reportes con estos filtros.";
  const counts = new Map<CategoryId, number>();
  for (const p of posts) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const parts = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id, n]) => `${n} de ${categoryOf(id).label.toLowerCase()}`);
  const last = [...posts].sort((a, b) => b.created - a.created)[0];
  return `${posts.length} ${posts.length === 1 ? "reporte" : "reportes"}: ${parts.join(", ")}. El más reciente: «${last.title}»${last.place ? " en " + last.place : ""}.`;
}

export interface Alert {
  category: CategoryId;
  place: string;
  recent: number;
  baseline: number;
}

/**
 * Detecta aumentos: en una misma zona (cuadrícula de ~0,5°) y categoría, al menos 3 reportes
 * en las últimas 48 h y el doble del promedio de 48 h de los 7 días anteriores.
 * Es una regla estadística simple, sin IA; no es un aviso oficial.
 */
export function detectAlerts(posts: Post[], now = Date.now()): Alert[] {
  const recentFrom = now - 2 * DAY;
  const baseFrom = now - 9 * DAY;
  const cells = new Map<string, { category: CategoryId; places: Map<string, number>; recent: number; older: number }>();
  for (const p of posts) {
    if (p.status === "Oculto" || p.example || p.created < baseFrom || p.created > now) continue;
    const key = `${p.category}|${Math.round(p.lat * 2)}|${Math.round(p.lng * 2)}`;
    const cell = cells.get(key) ?? { category: p.category, places: new Map(), recent: 0, older: 0 };
    if (p.created >= recentFrom) cell.recent++;
    else cell.older++;
    if (p.place) cell.places.set(p.place, (cell.places.get(p.place) ?? 0) + 1);
    cells.set(key, cell);
  }
  const alerts: Alert[] = [];
  for (const c of cells.values()) {
    const baseline = c.older / 3.5; // 7 días previos expresados por cada 48 h
    if (c.recent >= 3 && c.recent >= 2 * baseline) {
      const place = [...c.places.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "esta zona";
      alerts.push({ category: c.category, place, recent: c.recent, baseline: Math.round(baseline * 10) / 10 });
    }
  }
  return alerts.sort((a, b) => b.recent - a.recent).slice(0, 3);
}

export interface AiText {
  text: string;
  source: "ia" | "reglas";
}

const KEY = "caridad.comunidad.v1";
const now = Date.now();
const ago = (h: number) => now - h * 3_600_000;

/** Ejemplos claramente marcados para que el mapa no aparezca vacío sin servidor. */
const EXAMPLES: Post[] = [
  { id: "ej1", category: "agua", title: "Buzón colapsado en la avenida principal", body: "El desagüe rebalsa desde ayer y huele fuerte.", alias: "Ejemplo", place: "Trujillo centro", lat: -8.11, lng: -79.03, status: "Publicado", created: ago(5), replies: [], example: true },
  { id: "ej2", category: "electricidad", title: "Poste inclinado por las lluvias", body: "Hay cables bajos cerca de la escuela.", alias: "Ejemplo", place: "Huanchaco", lat: -8.08, lng: -79.12, status: "Publicado", created: ago(30), replies: [], example: true },
  { id: "ej3", category: "dengue", title: "Criaderos de zancudos en un terreno baldío", body: "Hay agua estancada y varios vecinos con fiebre.", alias: "Ejemplo", place: "Piura", lat: -5.19, lng: -80.63, status: "Publicado", created: ago(52), replies: [], example: true },
  { id: "ej4", category: "deslizamiento", title: "Caída de rocas en el cerro", body: "Se escucharon derrumbes en la ladera.", alias: "Ejemplo", place: "Chosica", lat: -11.93, lng: -76.69, status: "Publicado", created: ago(80), replies: [], example: true },
  { id: "ej5", category: "vias", title: "Puente peatonal dañado", body: "Pasa mucha gente; el tablero está roto.", alias: "Ejemplo", place: "Tumbes", lat: -3.57, lng: -80.45, status: "Publicado", created: ago(120), replies: [], example: true },
];

@Injectable({ providedIn: "root" })
export class CommunityService {
  readonly posts = signal<Post[]>([]);
  readonly mode = signal<"cargando" | "servidor" | "demo">("cargando");
  readonly loading = signal(false);
  readonly admin = signal(false);
  readonly all = computed(() => this.posts());
  private token = "";

  private tokenReady?: Promise<void>;
  /** Obtiene el token CSRF y si hay sesión de moderación; se hace una sola vez. */
  ensureToken(): Promise<void> {
    return (this.tokenReady ??= (async () => {
      try {
        const s = await (await fetch("/api/sesion", { cache: "no-store" })).json();
        this.token = s.token ?? "";
        this.admin.set(!!s.admin && location.pathname==="/admin/comunidad");
      } catch {
        /* sin servidor */
      }
    })());
  }

  async init() {
    this.loading.set(true);
    await this.ensureToken();
    try {
      const r = await fetch("/api/comunidad/posts", { cache: "no-store" });
      if (!r.ok) throw new Error();
      this.posts.set(await this.fetchAll());
      this.mode.set("servidor");
    } catch {
      this.posts.set(this.readLocal());
      this.mode.set("demo");
    } finally {
      this.loading.set(false);
    }
  }

  /** Para moderar, el panel ve también lo oculto. */
  private async fetchAll(): Promise<Post[]> {
    const url = this.admin() ? "/api/gestion/comunidad/posts" : "/api/comunidad/posts";
    let r = await fetch(url, { cache: "no-store" });
    if (!r.ok && this.admin()) r = await fetch("/api/comunidad/posts", { cache: "no-store" });
    if (!r.ok) throw new Error();
    return ((await r.json()) as Post[]).map((p) => ({ ...p, replies: p.replies ?? [] }));
  }

  private readLocal(): Post[] {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw) as Post[];
    } catch {
      /* usa ejemplos */
    }
    return EXAMPLES.map((p) => ({ ...p }));
  }
  private writeLocal() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.posts()));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  private async send(url: string, method: string, body?: unknown) {
    const r = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": this.token },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  /** Pide la categoría sugerida; usa IA del servidor si existe y reglas locales si no. */
  async suggest(title: string, body: string): Promise<{ category: CategoryId; source: "ia" | "reglas" }> {
    if (this.mode() === "servidor") {
      try {
        const r = await this.send("/api/comunidad/clasificar", "POST", { title, body });
        if (CATEGORIES.some((c) => c.id === r.category)) return r;
      } catch {
        /* cae a reglas */
      }
    }
    return { category: classifyByRules(`${title}. ${body}`), source: "reglas" };
  }

  /** Devuelve true si la publicación quedó en revisión y todavía no se ve. */
  async publish(input: NewPost): Promise<boolean> {
    if (this.mode() === "servidor") {
      const r = await this.send("/api/comunidad/posts", "POST", input);
      this.posts.set(await this.fetchAll());
      return !!r.held;
    }
    const review = reviewText(`${input.title}. ${input.body}`);
    const category = input.category || classifyByRules(`${input.title}. ${input.body}`);
    this.posts.update((l) => [
      { id: "l" + crypto.randomUUID(), category, title: input.title, body: input.body,
        alias: input.alias || "Vecino", place: input.place,
        lat: Math.round(input.lat * 100) / 100, lng: Math.round(input.lng * 100) / 100,
        status: review.held ? "Oculto" : "Publicado", flags: review.flags.join(","), created: Date.now(), replies: [] },
      ...l,
    ]);
    this.writeLocal();
    return review.held;
  }

  async reply(post: Post, alias: string, body: string): Promise<boolean> {
    if (this.mode() === "servidor") {
      const r = await this.send(`/api/comunidad/posts/${post.id}/respuestas`, "POST", { alias, body });
      this.posts.set(await this.fetchAll());
      return !!r.held;
    }
    const review = reviewText(body);
    this.posts.update((l) =>
      l.map((p) => p.id !== post.id ? p : { ...p, replies: [...p.replies,
        { id: "r" + crypto.randomUUID(), alias: alias || "Vecino", body, created: Date.now(),
          status: review.held ? "Oculto" : "Publicado", flags: review.flags.join(",") }] }),
    );
    this.writeLocal();
    return review.held;
  }

  /** Resumen con IA de los reportes dados; si no hay IA, usa el resumen local. */
  async summarize(scope: string, posts: Post[]): Promise<AiText> {
    const fallback: AiText = { text: localSummary(posts), source: "reglas" };
    if (this.mode() !== "servidor" || !posts.length) return fallback;
    try {
      const items = posts.slice(0, 30).map((p) => ({ category: p.category, title: p.title.slice(0, 120), place: p.place.slice(0, 120) }));
      const r = await this.send("/api/comunidad/resumen", "POST", { scope: scope.slice(0, 80), items });
      return r.text ? { text: r.text, source: "ia" } : fallback;
    } catch {
      return fallback;
    }
  }

  /** Reportes publicados de los últimos 7 días a menos de ~0,6° (≈65 km) del punto, por categoría. */
  nearbyCounts(lat: number, lng: number): Partial<Record<CategoryId, number>> {
    const since = Date.now() - 7 * DAY;
    const out: Partial<Record<CategoryId, number>> = {};
    for (const p of this.posts()) {
      if (p.status === "Oculto" || p.example || p.created < since) continue;
      if (Math.hypot(p.lat - lat, p.lng - lng) > 0.6) continue;
      out[p.category] = (out[p.category] ?? 0) + 1;
    }
    return out;
  }

  /** Consejo del clima con IA; devuelve null si no hay IA para que la página use su texto fijo. */
  async weatherAdvice(facts: Record<string, unknown>): Promise<string | null> {
    if (this.mode() !== "servidor") return null;
    try {
      const r = await this.send("/api/clima/consejo", "POST", facts);
      return r.text || null;
    } catch {
      return null;
    }
  }

  async setStatus(post: Post, status: "Publicado" | "Oculto") {
    await this.send(`/api/gestion/comunidad/posts/${post.id}/estado`, "POST", { status });
    this.posts.set(await this.fetchAll());
  }
  async setCategory(post: Post, category: CategoryId) {
    await this.send(`/api/gestion/comunidad/posts/${post.id}/categoria`, "POST", { category });
    this.posts.set(await this.fetchAll());
  }
  async setReplyStatus(reply: Reply, status: "Publicado" | "Oculto") {
    await this.send(`/api/gestion/comunidad/respuestas/${reply.id}/estado`, "POST", { status });
    this.posts.set(await this.fetchAll());
  }
  async remove(post: Post) {
    await this.send(`/api/gestion/comunidad/posts/${post.id}`, "DELETE");
    this.posts.set(await this.fetchAll());
  }
}
