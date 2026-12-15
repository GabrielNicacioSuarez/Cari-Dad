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

export interface Reply {
  id: string;
  alias: string;
  body: string;
  created: number;
  status?: string;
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

/** Filtro compartido por el modo servidor y el modo demostración. */
export function applyFilters(posts: Post[], f: Filters): Post[] {
  const q = plain(f.q.trim());
  const from = f.from ? limaDay(f.from, false) : -Infinity;
  const to = f.to ? limaDay(f.to, true) : Infinity;
  return posts
    .filter((p) => f.categories.has(p.category))
    .filter((p) => p.created >= from && p.created <= to)
    .filter((p) => !q || plain(`${p.title} ${p.body} ${p.place}`).includes(q))
    .sort((a, b) => b.created - a.created);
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

  async init() {
    this.loading.set(true);
    try {
      const s = await (await fetch("/api/sesion", { cache: "no-store" })).json();
      this.token = s.token ?? "";
      this.admin.set(!!s.email);
    } catch {
      /* sin servidor */
    }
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

  async publish(input: NewPost): Promise<void> {
    if (this.mode() === "servidor") {
      await this.send("/api/comunidad/posts", "POST", input);
      this.posts.set(await this.fetchAll());
      return;
    }
    const category = input.category || classifyByRules(`${input.title}. ${input.body}`);
    this.posts.update((l) => [
      { id: "l" + crypto.randomUUID(), category, title: input.title, body: input.body,
        alias: input.alias || "Vecino", place: input.place,
        lat: Math.round(input.lat * 100) / 100, lng: Math.round(input.lng * 100) / 100,
        status: "Publicado", created: Date.now(), replies: [] },
      ...l,
    ]);
    this.writeLocal();
  }

  async reply(post: Post, alias: string, body: string): Promise<void> {
    if (this.mode() === "servidor") {
      await this.send(`/api/comunidad/posts/${post.id}/respuestas`, "POST", { alias, body });
      this.posts.set(await this.fetchAll());
      return;
    }
    this.posts.update((l) =>
      l.map((p) => p.id !== post.id ? p : { ...p, replies: [...p.replies,
        { id: "r" + crypto.randomUUID(), alias: alias || "Vecino", body, created: Date.now() }] }),
    );
    this.writeLocal();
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
