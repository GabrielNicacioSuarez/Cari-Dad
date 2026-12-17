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
  items: Entry[];
  editors: string[];
  admins: string[];
  history: { event: string; actor: string; updated: number }[];
}
interface Session {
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
  "Equipo",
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
  "lock",
  "refresh",
];
function example(): Panel {
  const rows = [
    [
      "Reportes",
      "Agua en la vía principal",
      "Piura",
      "Pendiente",
      "El agua acumulada dificulta el paso cerca de la plaza.",
    ],
    [
      "Reportes",
      "Interrupción de agua",
      "Tumbes",
      "En revisión",
      "Vecinos informan un corte en el suministro de agua.",
    ],
    [
      "Reportes",
      "Desborde de quebrada",
      "La Libertad",
      "Pendiente",
      "Revisar el estado de la vía con la municipalidad.",
    ],
    [
      "Reportes",
      "Camino vecinal bloqueado",
      "Piura",
      "Aprobado",
      "Material acumulado en el camino.",
    ],
    [
      "Reportes",
      "Corte de energía",
      "Lambayeque",
      "Pendiente",
      "No hay energía en varias manzanas.",
    ],
    [
      "Reportes",
      "Aniego en el mercado",
      "Piura",
      "En revisión",
      "Se solicita contrastar el aviso con la municipalidad.",
    ],
    [
      "Reportes",
      "Corte de agua duplicado",
      "Tumbes",
      "Rechazado",
      "Caso repetido.",
    ],
    [
      "Reportes",
      "Puente cerrado",
      "Cajamarca",
      "Aprobado",
      "Cierre temporal del acceso.",
    ],
    [
      "Donaciones",
      "Campaña de kits familiares",
      "Todo el Perú",
      "Publicado",
      "Consultar la campaña y sus condiciones en la fuente.",
    ],
    [
      "Donaciones",
      "Acopio de alimentos",
      "Tumbes",
      "Borrador",
      "Confirmar el punto de entrega.",
    ],
    [
      "Prevención",
      "Plan familiar",
      "Todo el Perú",
      "Publicado",
      "Revisar el plan en familia.",
    ],
    [
      "Alertas",
      "Seguimiento de lluvias",
      "Piura",
      "Borrador",
      "Contrastar el aviso y su vigencia.",
    ],
    [
      "Noticias",
      "Entrega de agua segura",
      "Tumbes",
      "Publicado",
      "Jornada de apoyo a familias.",
    ],
    [
      "Contactos",
      "Directorio regional",
      "Piura",
      "Borrador",
      "Verificar la lista de sedes.",
    ],
    [
      "Chatbot",
      "¿Dónde puedo colaborar?",
      "Todo el Perú",
      "Borrador",
      "Consulta la sección Cómo ayudar.",
    ],
  ];
  const items = rows.map(([section, title, region, status, detail], i) => ({
    id: "DEMO-" + (101 + i),
    section,
    title,
    region,
    status,
    detail,
    revision: 1,
    source: section === "Reportes" ? "" : "https://www.gob.pe/",
    updated: Date.now() - (i + 1) * 3600000,
  }));
  return {
    items,
    admins: ["diego@example.org"],
    editors: ["editor@example.org"],
    history: items
      .slice(0, 5)
      .map((x) => ({
        actor: "diego@example.org",
        event: x.section + " · " + x.status + " · " + x.id,
        updated: x.updated,
      })),
  };
}
@Component({
  imports: [FormsModule, DatePipe, Icon],
  templateUrl: "./panel.html",
  styleUrl: "./panel.css",
})
export class Admin implements OnDestroy {
 hasMap=signal(false);
  readonly dates = new Intl.DateTimeFormat("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  readonly regions = ["Todo el Perú", ...departments];
  readonly menu = sections.map((name, i) => ({ name, icon: icons[i] }));
  readonly denied = location.search.includes("denegado");
  readonly localDemoAvailable = ["127.0.0.1", "localhost"].includes(location.hostname);
  section = signal("Resumen");
  search = signal("");
  filter = signal("");
  msg = signal("");
  busy = signal(false);
  state = signal<Panel>(blank);
  session = signal<Session | null>(null);
  demo = signal(false);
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
    () => this.state().items.filter((x) => x.status === "Publicado").length,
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
      if (
        !s.enabled &&
        this.localDemoAvailable &&
        new URLSearchParams(location.search).get("demo") === "1"
      ) {
        this.demo.set(true);
        this.session.set({ ...s, email: "diego@example.org", admin: true });
        this.state.set(example());
      } else if (s.email) { await this.refresh(); if (s.admin) {const cfg=await fetch("/api/incidencias/config").then(x=>x.json());this.hasMap.set(cfg.live);} }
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
  async change(item?: Entry, remove = "") {
    if (this.busy()) return;
    const mail = (remove || this.mail).trim().toLowerCase();
    if (
      !item &&
      [
        ...this.state().admins,
        ...(!remove ? this.state().editors : []),
      ].includes(mail)
    ) {
      this.msg.set("Esta cuenta ya tiene acceso.");
      return;
    }
    this.busy.set(true);
    try {
      if (this.demo()) {
        const s = this.state(),
          updated = Date.now();
        const entry = item
          ? { ...item, updated, id: item.id || "DEMO-" + updated }
          : null;
        const event = entry
          ? entry.section + " · " + entry.status + " · " + entry.title
          : (remove ? "Retiro de editor · " : "Alta de editor · ") + mail;
        this.state.set({
          ...s,
          items: entry
            ? [entry, ...s.items.filter((x) => x.id !== entry.id)]
            : s.items,
          editors: entry
            ? s.editors
            : remove
              ? s.editors.filter((x) => x !== mail)
              : [...s.editors, mail],
          history: [
            { actor: "diego@example.org", event, updated },
            ...s.history,
          ],
        });
      } else {
        await this.post(
          "/api/gestion/" + (item ? "guardar" : "permisos"),
          item || { email: mail, add: !remove },
        );
        await this.refresh();
      }
      this.draft.set(null);
      this.confirmRemoval.set("");
      this.mail = "";
      this.filter.set("");
      this.search.set("");
      this.msg.set(
        this.demo()
          ? "Cambio simulado. Se restablece al recargar."
          : "Cambios guardados.",
      );
    } catch (e) {
      this.msg.set(e instanceof Error ? e.message : "Error de conexión.");
    } finally {
      this.busy.set(false);
    }
  }
  async logout() {
    try {
      if (!this.demo()) await this.post("/gestion/salir", {});
      location.replace("/gestion");
    } catch {
      this.msg.set(
        "No se pudo confirmar el cierre. Recarga y vuelve a intentarlo.",
      );
    }
  }
}
