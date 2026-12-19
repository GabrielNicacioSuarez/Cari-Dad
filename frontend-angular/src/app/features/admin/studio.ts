import {
  Component,
  computed,
  signal,
  input,
  output,
  inject,
  OnChanges,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Catalog, combine, RecordItem } from "../../core/catalog";
import { stories, departments } from "../../content/editorial";
import { orgs, points } from "../donations/donations";
import { DEFAULT_PLACES } from "../contacts/contacts";
import { CITIES } from "../../core/weather";

const routes = [
  "/alertas",
  "/comunidad",
  "/donaciones",
  "/prevencion",
  "/prevencion/avisos",
  "/contactos",
  "/actualidad",
  "/clima",
  "/asistente",
];
const areas: Record<string, [string, string, string, string, string]> = {
  Donaciones: [
    "Red solidaria",
    "Gestiona campañas y destinos de entrega. Cada QR se genera con el enlace de la organización.",
    "org point",
    "/donaciones",
    "#ffdbbc",
  ],
  Prevención: [
    "Biblioteca y mochila",
    "Agrega guías por tema y artículos complementarios para la lista de preparación.",
    "guide bag",
    "/prevencion/preparacion",
    "#b5ebd6",
  ],
  Alertas: [
    "Vigilancia regional",
    "Publica emergencias por distrito durante 1 a 24 horas. Para recomendaciones regionales usa los avisos preventivos de abajo.",
    "alert",
    "/prevencion/avisos",
    "#ffc5b8",
  ],
  Noticias: [
    "Mesa de edición",
    "Al publicar, la noticia pasa al principio y aparece entre las tres notas de Inicio.",
    "news",
    "/actualidad",
    "#dcd3ff",
  ],
  Contactos: [
    "Directorio local",
    "Confirma el teléfono y las coordenadas antes de publicar. Las líneas nacionales son independientes.",
    "place",
    "/contactos",
    "#bfe6fa",
  ],
  Chatbot: [
    "Conversación con Solare",
    "Ajusta el saludo y las respuestas directas. Las preguntas guardadas se responden sin enviar la consulta al proveedor de IA.",
    "chat faq",
    "/asistente",
    "#ffe799",
  ],
  Portada: [
    "Primera impresión",
    "Diseña la bienvenida y elige a dónde llevan los botones. Al ocultar esta versión se recupera la portada anterior.",
    "home",
    "/",
    "#ffc9dc",
  ],
  Comunidad: [
    "Convivencia",
    "Fija mensajes sobre las conversaciones. Abre moderación para revisar aportes, categorías y respuestas.",
    "board",
    "/comunidad",
    "#bee9e4",
  ],
  Clima: [
    "Estación destacada",
    "Elige una ciudad y las unidades. Se conserva la ubicación que cada visitante haya elegido.",
    "weather",
    "/clima",
    "#c8dafd",
  ],
};
const types: Record<string, [string, string, string]> = {
  org: ["Organizaciones", "campaña", "name focus description url"],
  point: [
    "Acopio",
    "centro",
    "name entity address schedule priorityNeeds lat lng",
  ],
  guide: ["Guías", "guía", "title topic detail url"],
  bag: ["Mochila", "artículo", "name quantity detail"],
  alert: [
    "Avisos preventivos",
    "aviso",
    "title region level expires detail url",
  ],
  news: [
    "Ediciones",
    "noticia",
    "title category entity date regions summary url image alt credit",
  ],
  place: [
    "Directorio",
    "contacto",
    "name type typeLabel department province district address phone hours notes lat lng",
  ],
  chat: ["Saludo y modo", "configuración", "welcome mode"],
  faq: ["Preguntas frecuentes", "pregunta", "question answer"],
  home: [
    "Bienvenida",
    "portada",
    "title detail image alt action path secondary link tone order",
  ],
  board: ["Mensajes fijados", "mensaje", "title detail"],
  weather: ["Pronóstico", "estación", "city unit detail"],
};
const labels: Record<string, string> = {
  name: "Nombre",
  focus: "Campaña o línea de ayuda",
  description: "Descripción",
  url: "Enlace oficial HTTPS",
  entity: "Entidad",
  address: "Dirección",
  schedule: "Horario de recepción",
  priorityNeeds: "Qué se necesita",
  lat: "Latitud",
  lng: "Longitud",
  title: "Título",
  topic: "Mostrar en",
  detail: "Mensaje",
  quantity: "Cantidad y unidad",
  region: "Departamento",
  level: "Prioridad",
  expires: "Último día visible",
  category: "Categoría",
  date: "Fecha del hecho",
  regions: "Departamentos separados por comas",
  summary: "Resumen",
  image: "Imagen HTTPS o ruta local",
  alt: "Descripción de la imagen",
  credit: "Crédito de la foto",
  type: "Servicio",
  typeLabel: "Especialidad",
  department: "Departamento",
  province: "Provincia",
  district: "Distrito",
  phone: "Teléfono",
  hours: "Horario",
  notes: "Observaciones",
  welcome: "Mensaje de bienvenida",
  mode: "Disponibilidad",
  question: "Pregunta",
  answer: "Respuesta directa",
  action: "Primer botón",
  path: "Destino principal",
  secondary: "Segundo botón",
  link: "Segundo destino",
  tone: "Color de fondo",
  order: "Orden de lectura",
  city: "Ciudad destacada",
  unit: "Temperatura",
};
const choices: Record<string, string[]> = {
  topic: ["Preparación", "Salud", "Mapas", "Evacuación"],
  region: ["Todo el Perú", ...departments],
  level: ["Informativa", "Atención", "Urgente"],
  category: ["Estado", "Cooperación", "Solidaridad"],
  type: ["salud", "policia", "bomberos", "servicios"],
  mode: ["Completo", "Solo preguntas frecuentes", "Desactivado"],
  path: routes,
  link: routes,
  order: ["Atajos primero", "Noticias primero"],
  city: CITIES.map((c) => c.id),
  unit: ["°C", "°F"],
};
const initial: Record<string, any> = {
  chat: {
    welcome: "¡Hola! Soy Solare. ¿En qué puedo ayudarte?",
    mode: "Completo",
  },
  home: {
    title: "Un Perú que se cuida.",
    detail:
      "Mira qué pasa en tu barrio, prepárate para las lluvias y encuentra cómo ayudar a otras familias.",
    image: "/cordillera.svg",
    alt: "Un pueblo entre los Andes",
    action: "Explorar Comunidad",
    path: "/comunidad",
    secondary: "Cómo prepararme",
    link: "/prevencion",
    tone: "#277f92",
    order: "Atajos primero",
  },
  weather: {
    city: "lima",
    unit: "°C",
    detail: "Consulta el pronóstico para organizar tu día.",
  },
};
@Component({
  selector: "cd-studio",
  imports: [FormsModule],
  templateUrl: "./studio.html",
})
export class Studio implements OnChanges {
  section = input.required<string>();
  post = input.required<(path: string, data: object) => Promise<any>>();
  saved = output<void>();
  cat = inject(Catalog);
  types = types;
  labels = labels;
  choices = choices;
  area = computed(() => areas[this.section()]);
  kind = signal("org");
  single = computed(() => !!initial[this.kind()]);
  fields = computed(() => types[this.kind()][2].split(" "));
  rows = signal<RecordItem[]>([]);
  places = signal(DEFAULT_PLACES);
  loading = signal(true);
  busy = signal(false);
  message = signal("");
  query = signal("");
  draft = signal<RecordItem | null>(null);
  defaults: Record<string, any[]> = {
    org: orgs,
    point: points,
    news: stories.map((x) => ({ ...x, regions: x.departments.join(", ") })),
  };
  list = computed(() =>
    combine(
      this.kind(),
      this.kind() === "place"
        ? this.places()
        : this.defaults[this.kind()] || [],
      this.rows(),
      true,
    ),
  );
  matches = computed(() =>
    this.list().filter((x) =>
      JSON.stringify(Object.values(x))
        .toLowerCase()
        .includes(this.query().trim().toLowerCase()),
    ),
  );
  constructor() {
    void this.load();
  }
  ngOnChanges() {
    this.choose(this.area()[2].split(" ")[0]);
  }
  choose(k: string) {
    this.kind.set(k);
    this.message.set("");
    this.draft.set(null);
    this.query.set("");
    if (!this.loading() && this.single() && !this.list().length) this.open();
  }
  async load() {
    try {
      const res = await fetch("/api/gestion/catalogo", { cache: "no-store" });
      if (!res.ok) throw Error();
      this.rows.set(await res.json());
      const data = await fetch("/api/contactos")
        .then((r) => r.json())
        .catch(() => null);
      if (data?.contacts?.length) this.places.set(data.contacts);
      this.loading.set(false);
      if (this.single() && !this.list().length) this.open();
    } catch {
      this.message.set(
        "No se pudo leer el panel. Recarga para comprobar tu sesión.",
      );
    }
  }
  display(key: string, v: string) {
    return key === "city" ? CITIES.find((c) => c.id === v)?.name : v;
  }
  title(x: any) {
    return (
      x.name ||
      x.title ||
      x.question ||
      x.welcome ||
      this.display("city", x.city)
    );
  }
  make(x: any = {}): RecordItem {
    const k = this.kind(),
      data: Record<string, string> = {};
    for (const key of this.fields())
      data[key] = String(
        x[key] ?? initial[k]?.[key] ?? choices[key]?.[0] ?? "",
      );
    return {
      kind: k,
      id: String(x.id ?? (this.single() ? "main" : crypto.randomUUID())),
      data,
      visible: x.visible !== false,
      revision: x.revision || 0,
    };
  }
  open(x?: any) {
    this.message.set("");
    this.draft.set(this.make(x));
  }
  today = new Date(Date.now() - 18000000).toISOString().slice(0, 10);
  async save(r: RecordItem) {
    if (this.busy()) return;
    for (const [key, value] of Object.entries(r.data))
      r.data[key] = String(value ?? "").trim();
    this.busy.set(true);
    this.message.set("");
    try {
      await this.post()("/api/gestion/catalogo", r);
      this.cat.announce();
      this.saved.emit();
      this.draft.set(null);
      this.query.set("");
      this.message.set(
        r.visible ? "Cambios publicados." : "Oculto en la web pública.",
      );
      await this.load();
    } catch (e) {
      this.message.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
  toggle(x: any) {
    void this.save({ ...this.make(x), visible: x.visible === false });
  }
}
