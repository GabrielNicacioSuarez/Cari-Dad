import { Catalog } from "../../core/catalog";
import { inject as useCatalog } from "@angular/core";
import { Studio } from "./studio";
import { Component, signal, computed, OnDestroy } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe } from "@angular/common";
import { Icon } from "../../shared/ui";
import { departments } from "../../content/editorial";

export interface Entry {
  id: string;
  title: string;
  section: string;
  region: string;
  detail: string;
  status: string;
  source: string;
  revision: number;
  updated: number;
}
interface Panel {
  hidden?: string[];
  items: Entry[];
  editors: string[];
  admins: string[];
  history: { event: string; actor: string; updated: number }[];
}
interface Session {
  local: boolean;
  enabled: boolean;
  admin: boolean;
  email: string;
  token: string;
}
const blank: Panel = { items: [], editors: [], admins: [], history: [] };
const sections = [
  "Resumen",
  "Reportes",
  "Donaciones",
  "Prevención",
  "Alertas",
  "Noticias",
  "Contactos",
  "Chatbot",
  "Portada",
  "Comunidad",
  "Clima",
  "Historial",
];
const icons = [
  "home",
  "pin",
  "heart",
  "shield",
  "bell",
  "copy",
  "cross",
  "info",
  "home",
  "pin",
  "sun",
  "refresh",
];
@Component({
  imports: [Studio, FormsModule, DatePipe, Icon],
  templateUrl: "./panel.html",
  styleUrl: "./panel.css",
})
export class Admin implements OnDestroy {
  communityCount = signal<number | null>(null);
  hasMap = signal(false);
  readonly dates = new Intl.DateTimeFormat("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  readonly regions = ["Todo el Perú", ...departments];
  readonly menu = sections.map((name, i) => ({ name, icon: icons[i] }));
  readonly denied = location.search.includes("denegado");
  cat = useCatalog(Catalog);
  legacy = signal(false);
  custom = computed(
    () => !["Resumen", "Historial", "Reportes"].includes(this.section()),
  );
  section = signal("Resumen");
  search = signal("");
  filter = signal("");
  msg = signal("");
  busy = signal(false);
  state = signal<Panel>(blank);
  session = signal<Session | null>(null);

  loading = signal(true);
  mail = "";
  draft = signal<Entry | null>(null);
  confirmRemoval = signal("");
  reports = computed(() =>
    this.state().items.filter((x) => x.section === "Reportes"),
  );
  pending = computed(
    () => this.reports().filter((x) => x.status === "Pendiente").length,
  );
  published = computed(
    () =>
      this.state().items.filter((x) => x.status === "Publicado").length +
      this.cat
        .rows()
        .filter(
          (r) =>
            r.visible &&
            (!r.data["expires"] ||
              r.data["expires"] >=
                new Date(Date.now() - 18000000).toISOString().slice(0, 10)),
        ).length,
  );
  drafts = computed(
    () => this.state().items.filter((x) => x.status === "Borrador").length,
  );
  grouped = computed(() => {
    const counts = new Map<string, number>();
    for (const x of this.reports())
      counts.set(x.region, (counts.get(x.region) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
  });
  summary = computed(() => this.section() === "Resumen");
  statusList = computed(() =>
    this.section() === "Reportes"
      ? ["Pendiente", "En revisión", "Aprobado", "Rechazado"]
      : ["Borrador", "Publicado", "Archivado"],
  );
  visible = computed(() => {
    if (this.summary()) return this.reports().slice(0, 5);
    const q = this.search().trim().toLowerCase();
    return this.state().items.filter(
      (x) =>
        x.section === this.section() &&
        (!this.filter() || x.status === this.filter()) &&
        [x.title, x.region, x.id].join(" ").toLowerCase().includes(q),
    );
  });
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    void this.load();
  }
  ngOnDestroy() {
    clearTimeout(this.timer);
  }
  async load() {
    try {
      const r = await fetch("/api/sesion", { cache: "no-store" });
      if (!r.ok) throw Error();
      const s: Session = await r.json();
      this.session.set(s);
      if (s.admin) {
        await this.refresh();
        if (new URLSearchParams(location.search).get("seccion") === "Alertas")
          this.go("Alertas");
        if (s.admin) {
          const cfg = await fetch("/api/incidencias/config").then((x) =>
            x.json(),
          );
          this.hasMap.set(cfg.live);
        }
      }
    } catch {
      this.session.set(null);
      this.msg.set(
        "No se pudo conectar con el servidor. Vuelve a cargar la página.",
      );
    } finally {
      this.loading.set(false);
    }
  }
  async refresh() {
    const r = await fetch("/api/gestion/panel", { cache: "no-store" });
    if (!r.ok) {
      this.lock();
      throw Error();
    }
    this.state.set(await r.json());
    const feed = await fetch("/api/gestion/comunidad/posts", {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    this.communityCount.set(Array.isArray(feed) ? feed.length : null);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.lock(), 24 * 60 * 1000);
  }
  lock() {
    this.session.set(null);
    this.state.set(blank);
    this.draft.set(null);
    this.msg.set("Vuelve a iniciar sesión para continuar.");
  }
  go(name: string, filter = "") {
    this.legacy.set(false);
    this.section.set(name);
    this.search.set("");
    this.filter.set(filter);
    this.draft.set(null);
    this.confirmRemoval.set("");
    this.msg.set("");
    window.scrollTo(0, 0);
  }
  edit(x?: Entry) {
    if (x && this.summary()) this.go("Reportes");
    this.msg.set("");
    this.draft.set(
      x
        ? { ...x }
        : {
            id: "",
            title: "",
            section: this.section(),
            region: "Todo el Perú",
            source: "",
            detail: "",
            status: "Borrador",
            revision: 0,
            updated: 0,
          },
    );
    window.scrollTo(0, 0);
  }
  toggleVisibility(x: Entry) {
    return this.change({
      ...x,
      status: x.status === "Publicado" ? "Archivado" : "Publicado",
    });
  }
  write = (path: string, data: object) => this.post(path, data);
  hasNotes = computed(() =>
    this.state().items.some((x) => x.section === this.section()),
  );
  async post(path: string, data: object) {
    const r = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-TOKEN": this.session()!.token,
      },
      body: JSON.stringify(data),
    });
    if (r.status === 401 || r.status === 403) {
      this.lock();
      throw Error("Acceso caducado o sin permiso. Recarga la página.");
    }
    if (r.status === 409)
      throw Error("El registro cambió. Recarga antes de editar.");
    if (!r.ok)
      throw Error(
        "Revisa los campos y la fuente HTTPS. No se guardaron los cambios.",
      );
  }
  async change(item: Entry) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.post("/api/gestion/guardar", item);
      this.cat.announce();
      await this.refresh();
      this.draft.set(null);
      this.confirmRemoval.set("");
      this.mail = "";
      this.filter.set("");
      this.search.set("");
      this.msg.set("Cambios guardados.");
    } catch (e) {
      this.msg.set(e instanceof Error ? e.message : "Error de conexión.");
    } finally {
      this.busy.set(false);
    }
  }
  blocks = [
    ["atajos", "Accesos rápidos"],
    ["historias", "Ayuda en las regiones"],
    ["transparencia", "Transparencia"],
    ["preparacion", "Preparación en familia"],
  ];
  async block(id: string, show: boolean) {
    this.busy.set(true);
    try {
      await this.post("/api/gestion/visibilidad", { id, show });
      this.cat.announce();
      await this.refresh();
      this.msg.set("Portada actualizada.");
    } catch {
      this.msg.set("No se pudo actualizar. Revisa tu sesión.");
    } finally {
      this.busy.set(false);
    }
  }
  moderate() {
    location.assign("/admin/comunidad");
  }
  async logout() {
    try {
      await this.post("/gestion/salir", {});
      location.replace("/admin");
    } catch {
      this.msg.set(
        "No se pudo confirmar el cierre. Recarga y vuelve a intentarlo.",
      );
    }
  }
}
