import {Catalog} from "../../core/catalog";
import {inject as useCatalog} from "@angular/core";
import {
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { DomSanitizer } from "@angular/platform-browser";
import { ZoneStore, mapsUrl } from "../../core/api";
import { ZonePicker } from "../../shared/zone-picker";
import {
  GeoPoint,
  SosQrMode,
  autoDetectTerritory,
  buildEmergencyQrPayload,
  buildSosLockscreenDataUrl,
  formatDistance,
  haversineKm,
} from "../../shared/qr";

export interface EmergencyPlace {
  id: string;
  type: "salud" | "policia" | "bomberos" | "servicios";
  typeLabel: string;
  department: string;
  province: string;
  district: string;
  name: string;
  address: string;
  phone: string;
  dial: string;
  hours: string;
  notes: string;
  lat: number;
  lng: number;
  verificado: boolean;
  distanceKm?: number;
  distanceText?: string;
  isClosest?: boolean;
}

interface CitizenUser {
  id: string;
  email: string;
  displayName: string;
}

interface SosCardData {
  id: string;
  fullName: string;
  dni: string;
  bloodType: string;
  contactName: string;
  contactPhone: string;
  medicalNotes: string;
  addressRef: string;
  qrMode: SosQrMode;
  createdAt?: number;
  updatedAt?: number;
}

export const DEFAULT_PLACES: EmergencyPlace[] = [
  {
    id: "hrdt",
    type: "salud",
    typeLabel: "Hospital Nivel III",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Hospital Regional Docente de Trujillo",
    address: "Av. Mansiche 795, Trujillo",
    phone: "(044) 231581",
    dial: "044231581",
    hours: "Emergencias 24 horas",
    notes: "Atención de trauma, dengue con signos de alarma y emergencias críticas.",
    lat: -8.1056,
    lng: -79.0336,
    verificado: false,
  },
  {
    id: "belen",
    type: "salud",
    typeLabel: "Hospital Nivel III",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Hospital Belén de Trujillo",
    address: "Jr. Bolívar 350, Centro Histórico",
    phone: "(044) 245281",
    dial: "044245281",
    hours: "Emergencias 24 horas",
    notes: "Emergencias generales, pediatría y materno-infantil.",
    lat: -8.1135,
    lng: -79.0298,
    verificado: false,
  },
  {
    id: "lazarte",
    type: "salud",
    typeLabel: "Hospital EsSalud",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Hospital Víctor Lazarte Echegaray",
    address: "Prolongación Unión 1350, Trujillo",
    phone: "(044) 216119",
    dial: "044216119",
    hours: "Emergencias 24 horas",
    notes: "Emergencias médicas para asegurados y urgencias vitales.",
    lat: -8.1089,
    lng: -79.0152,
    verificado: false,
  },
  {
    id: "posta-porvenir",
    type: "salud",
    typeLabel: "Hospital Distrital",
    department: "La Libertad",
    province: "Trujillo",
    district: "El Porvenir",
    name: "Hospital Distrital Santa Isabel",
    address: "Av. Pumacahua 1250, El Porvenir",
    phone: "(044) 401218",
    dial: "044401218",
    hours: "24 horas",
    notes: "Primera respuesta médica cerca de la quebrada San Ildefonso.",
    lat: -8.0812,
    lng: -79.0021,
    verificado: false,
  },
  {
    id: "posta-esperanza",
    type: "salud",
    typeLabel: "Hospital Distrital",
    department: "La Libertad",
    province: "Trujillo",
    district: "La Esperanza",
    name: "Hospital Distrital Jerusalén",
    address: "Av. Egipto Cdra. 4, La Esperanza",
    phone: "(044) 271492",
    dial: "044271492",
    hours: "24 horas",
    notes: "Atención médica de urgencia y descarte febril de dengue.",
    lat: -8.0758,
    lng: -79.0448,
    verificado: false,
  },
  {
    id: "pnp-ayacucho",
    type: "policia",
    typeLabel: "Comisaría PNP",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Comisaría PNP Ayacucho (Centro)",
    address: "Jr. Ayacucho 410, Trujillo",
    phone: "(044) 291437",
    dial: "044291437",
    hours: "24 horas",
    notes: "Seguridad ciudadana y apoyo ante emergencias en el centro de Trujillo.",
    lat: -8.1112,
    lng: -79.0265,
    verificado: false,
  },
  {
    id: "pnp-noria",
    type: "policia",
    typeLabel: "Comisaría PNP",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Comisaría PNP La Noria",
    address: "Av. Villarreal Cdra. 6, La Noria",
    phone: "(044) 217491",
    dial: "044217491",
    hours: "24 horas",
    notes: "Patrullaje sectorial y coordinación de auxilio en zona este.",
    lat: -8.1149,
    lng: -79.0128,
    verificado: false,
  },
  {
    id: "pnp-victor-larco",
    type: "policia",
    typeLabel: "Comisaría PNP",
    department: "La Libertad",
    province: "Trujillo",
    district: "Víctor Larco",
    name: "Comisaría PNP Buenos Aires",
    address: "Av. Víctor Larco 1620, Buenos Aires",
    phone: "(044) 285212",
    dial: "044285212",
    hours: "24 horas",
    notes: "Auxilio en borde costero, oleajes anómalos y evacuación.",
    lat: -8.1388,
    lng: -79.0475,
    verificado: false,
  },
  {
    id: "pnp-porvenir",
    type: "policia",
    typeLabel: "Comisaría PNP",
    department: "La Libertad",
    province: "Trujillo",
    district: "El Porvenir",
    name: "Comisaría PNP Sánchez Carrión",
    address: "Calle Micaela Bastidas 820, El Porvenir",
    phone: "(044) 400311",
    dial: "044400311",
    hours: "24 horas",
    notes: "Primera línea de alerta y evacuación por activación de quebradas.",
    lat: -8.0825,
    lng: -79.0005,
    verificado: false,
  },
  {
    id: "bomberos-26",
    type: "bomberos",
    typeLabel: "Compañía de Bomberos",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Cía. Bomberos Salvadora Trujillo N.° 26",
    address: "Av. España 505, Trujillo",
    phone: "(044) 233333",
    dial: "044233333",
    hours: "24 horas",
    notes: "Rescate vehicular, incendios urbanos y cables energizados caídos.",
    lat: -8.1139,
    lng: -79.0235,
    verificado: false,
  },
  {
    id: "bomberos-177",
    type: "bomberos",
    typeLabel: "Compañía de Bomberos",
    department: "La Libertad",
    province: "Trujillo",
    district: "El Porvenir",
    name: "Cía. Bomberos El Porvenir N.° 177",
    address: "Av. Sánchez Carrión, El Porvenir",
    phone: "(044) 402116",
    dial: "044402116",
    hours: "24 horas",
    notes: "Rescate en inundaciones, lodo y derrumbes en sector norte-este.",
    lat: -8.084,
    lng: -79.004,
    verificado: false,
  },
  {
    id: "hidrandina",
    type: "servicios",
    typeLabel: "Riesgo Eléctrico",
    department: "La Libertad",
    province: "Trujillo",
    district: "La Libertad",
    name: "Hidrandina · Emergencias Eléctricas",
    address: "Jr. San Martín 831, Trujillo",
    phone: "0800-1-0027",
    dial: "080010027",
    hours: "24 horas · Línea gratuita",
    notes: "Reporta cables caídos, postes inclinados o chispazos. Mantente a 10 metros.",
    lat: -8.1101,
    lng: -79.0291,
    verificado: false,
  },
  {
    id: "sedalib",
    type: "servicios",
    typeLabel: "Agua y Alcantarillado",
    department: "La Libertad",
    province: "Trujillo",
    district: "Trujillo",
    name: "Sedalib · Emergencias de Desagüe",
    address: "Av. Federico Villarreal 1300, Trujillo",
    phone: "(044) 480555",
    dial: "044480555",
    hours: "24 horas",
    notes: "Reporta buzones sin tapa, colapso de desagües y aniegos contaminados.",
    lat: -8.1162,
    lng: -79.0079,
    verificado: false,
  },
];

function normText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

@Component({
  host: {
    "(window:online)": "isOnline.set(true)",
    "(window:offline)": "isOnline.set(false)",
  },
  selector: "app-emergency-contacts",
  imports: [CommonModule, FormsModule, ZonePicker],
  templateUrl: "./contacts.html",
  styleUrl: "./contacts.css",
})
export class Contacts implements OnDestroy {
  readonly zone = inject(ZoneStore);
  private readonly sanitizer = inject(DomSanitizer);

  readonly filterTabs = [
    { id: "todos", label: "Todos" },
    { id: "salud", label: "Hospitales y Salud" },
    { id: "policia", label: "Comisarías PNP" },
    { id: "bomberos", label: "Bomberos" },
    { id: "servicios", label: "Luz y Agua" },
  ] as const;

  readonly nationalLines = [
    {
      number: "105",
      dial: "105",
      name: "Policía Nacional (PNP)",
      category: "Seguridad y rescate",
      description: "Central de emergencias policiales, patrullaje e intervención inmediata.",
    },
    {
      number: "116",
      dial: "116",
      name: "Bomberos Voluntarios",
      category: "Incendios y derrumbes",
      description: "Rescate en estructuras colapsadas, incendios, fugas de gas y cortocircuitos.",
    },
    {
      number: "106",
      dial: "106",
      name: "SAMU Ambulancias",
      category: "Urgencia médica",
      description: "Según cobertura local. Atención prehospitalaria y traslado en ambulancia.",
    },
    {
      number: "115",
      dial: "115",
      name: "Defensa Civil INDECI",
      category: "Desastres y huaicos",
      description: "Orientación oficial ante inundaciones, activación de quebradas y albergues.",
    },
  ];

  isOnline = signal(navigator.onLine);
  gpsActive = signal(false);
  gpsLoading = signal(false);
  userCoords = signal<GeoPoint | null>(null);
  detectedTerritory = signal("");
  gpsFeedback = signal("");
  gpsWarn = signal(false);

  cat=useCatalog(Catalog);
  rawPlaces=signal<EmergencyPlace[]>(DEFAULT_PLACES);
  places=computed<EmergencyPlace[]>(()=>this.cat.list("place",this.rawPlaces()));
  contactsSource = signal<"postgres" | "pilot">("pilot");

  filter = signal<"todos" | "salud" | "policia" | "bomberos" | "servicios">("todos");
  query = signal("");
  copiedNumber = signal("");
  selectedPlace = signal<EmergencyPlace | null>(null);
  printedAt = signal(new Date().toLocaleString("es-PE"));

  // Herramientas de auxilio y tarjeta SOS
  speaking = signal(false);
  listening = signal(false);
  showSosCardBuilder = signal(false);
  cardFeedback = signal("");
  cardWarn = signal(false);

  fullName = signal("");
  dni = signal("");
  bloodType = signal("");
  contactName = signal("");
  contactPhone = signal("");
  medicalNotes = signal("");
  addressRef = signal("");
  qrMode = signal<SosQrMode>("vcard");

  // Cuenta ciudadana opcional para persistir la tarjeta SOS en PostgreSQL
  authEnabled = signal(false);
  authUser = signal<CitizenUser | null>(null);
  authPanelOpen = signal(false);
  authMode = signal<"login" | "register">("login");
  authEmail = signal("");
  authPassword = signal("");
  authName = signal("");
  authLoading = signal(false);
  authFeedback = signal("");
  authWarn = signal(false);
  savedCards = signal<SosCardData[]>([]);
  editingCardId = signal<string | null>(null);
  maxCards = signal(10);
  hasSavedCard = computed(() => this.savedCards().length > 0);
  private csrfToken = "";

  hasOptionalSosData = computed(() =>
    Boolean(
      this.fullName().trim() ||
        this.dni().trim() ||
        this.bloodType().trim() ||
        this.contactName().trim() ||
        this.contactPhone().trim() ||
        this.medicalNotes().trim() ||
        this.addressRef().trim(),
    ),
  );

  hasActiveZone = computed(() => Boolean(this.zone.zone().dep));
  activeZoneLabel = computed(() => this.zone.zone().label || "Todo el Perú");

  sortedPlaces = computed(() => {
    const coords = this.userCoords();
    const list = this.places().map((p) => {
      if (!coords) {
        return { ...p, distanceKm: undefined, distanceText: "", isClosest: false };
      }
      const km = haversineKm(coords.lat, coords.lng, p.lat, p.lng);
      return { ...p, distanceKm: km, distanceText: formatDistance(km), isClosest: false };
    });
    if (coords) {
      list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  });

  filteredPlaces = computed(() => {
    const f = this.filter();
    const q = normText(this.query());
    const z = this.zone.zone();

    const items = this.sortedPlaces().filter((p) => {
      if (f !== "todos" && p.type !== f) return false;
      if (!this.matchesZone(p, z)) return false;
      if (!q) return true;
      const haystack = normText(`${p.name} ${p.district} ${p.province} ${p.department} ${p.typeLabel} ${p.notes} ${p.address}`);
      return haystack.includes(q);
    });

    return items.map((item, idx) => ({
      ...item,
      isClosest: this.gpsActive() && idx === 0 && item.distanceKm !== undefined,
    }));
  });

  activePlace = computed(() => {
    const list = this.filteredPlaces();
    const sel = this.selectedPlace();
    if (!list.length) return null;
    return list.find((item) => item.id === sel?.id) || list[0];
  });

  filterGuidance = computed(() => {
    const f = this.filter();
    if (f === "servicios") {
      return "Qué informar al llamar: indica la calle exacta, referencia de esquina y código del poste o estado del buzón sin tapa. Nunca pises charcos cerca de cables caídos.";
    }
    if (f === "salud") {
      return "Acude de inmediato al hospital más cercano si hay fiebre alta con dolor abdominal intenso, vómitos persistentes o sangrado (signos de alarma de dengue).";
    }
    if (f === "policia") {
      return "Al llamar al 105 o a la comisaría más cercana, indica distrito, referencia visible y si hay vías bloqueadas o personas aisladas.";
    }
    if (f === "bomberos") {
      return "Corta la llave térmica general si entra agua a tu vivienda y aléjate de paredes húmedas o postes inclinados.";
    }
    return "";
  });

  externalZoneSearchUrl = computed(() => {
    const placeType =
      this.filter() === "salud"
        ? "hospital centro de salud"
        : this.filter() === "policia"
          ? "comisaria PNP"
          : this.filter() === "bomberos"
            ? "bomberos"
            : this.filter() === "servicios"
              ? "emergencias luz agua"
              : "hospital comisaria bomberos";
    const where = this.hasActiveZone() ? this.activeZoneLabel() : "Perú";
    return mapsUrl(`${placeType} ${where} Perú`);
  });

  mapEmbedUrl = computed(() => {
    const target = this.activePlace();
    if (!target) return null;
    const query = `${target.lat},${target.lng}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`,
    );
  });

  constructor() {
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const cat = params.get("categoria");
        if (cat === "salud" || cat === "policia" || cat === "bomberos" || cat === "servicios") {
          this.setFilter(cat);
        } else {
          this.setFilter("todos");
        }
      });

    void this.loadContacts();
    void this.loadCitizenSession();
  }

  ngOnDestroy() {
    window.speechSynthesis?.cancel();
  }

  private matchesZone(
    place: EmergencyPlace,
    z: ReturnType<ZoneStore["zone"]>,
  ): boolean {
    if (!z.dep) return true;
    if (z.depName && normText(place.department) !== normText(z.depName)) return false;
    if (!z.prov) return true;
    if (z.provName && normText(place.province) !== normText(z.provName)) return false;
    if (!z.dist) return true;
    // Cobertura regional (ej. Hidrandina aplica a toda La Libertad).
    if (normText(place.district) === normText(place.department)) return true;

    const rawDist =
      ("distName" in z && typeof (z as { distName?: unknown }).distName === "string"
        ? (z as { distName: string }).distName
        : "") ||
      (z.label.split(/[\/·,]+/).pop() ?? "");
    const targetDist = normText(rawDist);
    const placeDist = normText(place.district);
    if (!targetDist) return true;
    return targetDist.includes(placeDist) || placeDist.includes(targetDist);
  }

  private async loadContacts() {
    try {
      const res = await fetch("/api/contactos", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.contacts) && data.contacts.length > 0) {
        this.rawPlaces.set(data.contacts as EmergencyPlace[]);
        this.contactsSource.set(data.source === "postgres" ? "postgres" : "pilot");
      }
    } catch {
      // Mantiene el directorio piloto integrado para funcionar sin conexión.
    }
  }

  private async loadCitizenSession() {
    try {
      const res = await fetch("/api/ciudadano/sesion", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const data = await res.json();
      this.authEnabled.set(Boolean(data?.enabled));
      if (typeof data?.maxCards === "number" && data.maxCards > 0) {
        this.maxCards.set(data.maxCards);
      }
      this.csrfToken = typeof data?.token === "string" ? data.token : "";
      if (data?.authenticated && data?.user) {
        this.authUser.set(data.user as CitizenUser);
        const list = Array.isArray(data?.cards)
          ? (data.cards as SosCardData[])
          : data?.card
            ? [data.card as SosCardData]
            : [];
        this.savedCards.set(list);
        if (list.length > 0 && !this.editingCardId()) {
          this.applyCard(list[0]);
        }
      } else {
        this.authUser.set(null);
        this.savedCards.set([]);
        this.editingCardId.set(null);
      }
    } catch {
      this.authEnabled.set(false);
    }
  }

  cardTitle(card: SosCardData): string {
    return card.fullName?.trim() || "Tarjeta sin nombre";
  }

  cardSummary(card: SosCardData): string {
    const parts: string[] = [];
    if (card.bloodType) parts.push(card.bloodType);
    if (card.dni) parts.push(`DNI ${card.dni}`);
    if (card.contactName || card.contactPhone) {
      const contact = [card.contactName, card.contactPhone].filter(Boolean).join(" · ");
      parts.push(`Contacto: ${contact}`);
    }
    if (card.addressRef?.trim()) parts.push(`Ref.: ${card.addressRef.trim()}`);
    return parts.join(" · ") || "Sin datos adicionales";
  }

  private applyCard(card: SosCardData | null) {
    if (!card) {
      this.editingCardId.set(null);
      return;
    }
    this.editingCardId.set(card.id || null);
    this.fullName.set(card.fullName || "");
    this.dni.set(card.dni || "");
    this.bloodType.set(card.bloodType || "");
    this.contactName.set(card.contactName || "");
    this.contactPhone.set(card.contactPhone || "");
    this.medicalNotes.set(card.medicalNotes || "");
    this.addressRef.set(card.addressRef || "");
    this.qrMode.set(card.qrMode === "gps" ? "gps" : "vcard");
  }

  loadSavedCard(card: SosCardData) {
    this.applyCard(card);
    this.showSosCardBuilder.set(true);
    this.authWarn.set(false);
    this.authFeedback.set(
      `Tarjeta "${this.cardTitle(card)}" cargada. Puedes editarla o descargar su QR.`,
    );
  }

  startNewSosCard() {
    this.clearOptionalSosData();
    this.showSosCardBuilder.set(true);
    this.authWarn.set(false);
    this.authFeedback.set("Campos listos para registrar una nueva tarjeta.");
  }

  async submitAuth() {
    this.authFeedback.set("");
    this.authWarn.set(false);
    if (!this.csrfToken) {
      await this.loadCitizenSession();
    }
    const mode = this.authMode();
    const endpoint = mode === "register" ? "/api/ciudadano/registro" : "/api/ciudadano/login";
    this.authLoading.set(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": this.csrfToken,
        },
        body: JSON.stringify({
          email: this.authEmail().trim(),
          password: this.authPassword(),
          displayName: mode === "register" ? this.authName().trim() : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        this.authWarn.set(true);
        this.authFeedback.set(data?.error || "No se pudo completar el acceso.");
        return;
      }
      if (typeof data?.token === "string") this.csrfToken = data.token;
      if (typeof data?.maxCards === "number" && data.maxCards > 0) {
        this.maxCards.set(data.maxCards);
      }
      this.authUser.set(data.user as CitizenUser);
      this.authPassword.set("");
      this.authPanelOpen.set(false);
      const list = Array.isArray(data?.cards)
        ? (data.cards as SosCardData[])
        : data?.card
          ? [data.card as SosCardData]
          : [];
      this.savedCards.set(list);
      if (list.length > 0) {
        this.applyCard(list[0]);
        this.showSosCardBuilder.set(true);
        this.authFeedback.set(
          list.length === 1
            ? "Sesión iniciada y tarjeta SOS cargada desde tu cuenta."
            : `Sesión iniciada. Se cargaron ${list.length} tarjetas SOS guardadas.`,
        );
      } else {
        this.editingCardId.set(null);
        this.authFeedback.set(
          mode === "register"
            ? "Cuenta creada. Ya puedes guardar tu tarjeta SOS en la base de datos."
            : "Sesión iniciada. Aún no tienes tarjetas SOS guardadas.",
        );
      }
    } catch {
      this.authWarn.set(true);
      this.authFeedback.set("Sin conexión con el servidor. Puedes usar tu tarjeta sin iniciar sesión.");
    } finally {
      this.authLoading.set(false);
    }
  }

  async saveSosCardToAccount() {
    if (!this.authUser()) return;
    const currentId = this.editingCardId();
    const isUpdate = Boolean(currentId);
    const url = isUpdate
      ? `/api/ciudadano/tarjetas/${encodeURIComponent(currentId!)}`
      : "/api/ciudadano/tarjetas";
    this.authLoading.set(true);
    this.authFeedback.set("");
    this.authWarn.set(false);
    try {
      const res = await fetch(url, {
        method: isUpdate ? "PUT" : "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": this.csrfToken,
        },
        body: JSON.stringify({
          fullName: this.fullName(),
          dni: this.dni(),
          bloodType: this.bloodType(),
          contactName: this.contactName(),
          contactPhone: this.contactPhone(),
          medicalNotes: this.medicalNotes(),
          addressRef: this.addressRef(),
          qrMode: this.qrMode(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          this.authUser.set(null);
          this.savedCards.set([]);
          this.editingCardId.set(null);
        }
        this.authWarn.set(true);
        this.authFeedback.set(data?.error || "No se pudo guardar la tarjeta.");
        return;
      }
      const saved = data?.card as SosCardData | undefined;
      if (Array.isArray(data?.cards)) {
        this.savedCards.set(data.cards as SosCardData[]);
      }
      if (saved?.id) {
        this.editingCardId.set(saved.id);
      }
      const label = saved ? this.cardTitle(saved) : "SOS";
      this.authFeedback.set(
        isUpdate
          ? `Tarjeta "${label}" actualizada en tu cuenta (PostgreSQL).`
          : `Tarjeta "${label}" guardada en tu cuenta (PostgreSQL).`,
      );
    } catch {
      this.authWarn.set(true);
      this.authFeedback.set("No se pudo conectar con el servidor para guardar tu tarjeta.");
    } finally {
      this.authLoading.set(false);
    }
  }

  async deleteSavedSosCard(card: SosCardData) {
    if (!this.authUser() || !card?.id) return;
    if (!confirm(`¿Eliminar la tarjeta "${this.cardTitle(card)}" de tu cuenta?`)) return;
    this.authLoading.set(true);
    this.authFeedback.set("");
    this.authWarn.set(false);
    try {
      const res = await fetch(`/api/ciudadano/tarjetas/${encodeURIComponent(card.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "X-CSRF-TOKEN": this.csrfToken },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          this.authUser.set(null);
          this.savedCards.set([]);
          this.editingCardId.set(null);
        }
        this.authWarn.set(true);
        this.authFeedback.set(data?.error || "No se pudo eliminar la tarjeta.");
        return;
      }
      if (Array.isArray(data?.cards)) {
        this.savedCards.set(data.cards as SosCardData[]);
      } else {
        this.savedCards.update((list) => list.filter((item) => item.id !== card.id));
      }
      if (this.editingCardId() === card.id) {
        this.clearOptionalSosData();
      }
      this.authFeedback.set(`Tarjeta "${this.cardTitle(card)}" eliminada de tu cuenta.`);
    } catch {
      this.authWarn.set(true);
      this.authFeedback.set("Error de conexión al eliminar la tarjeta.");
    } finally {
      this.authLoading.set(false);
    }
  }

  async logoutCitizen() {
    this.authLoading.set(true);
    try {
      const res = await fetch("/api/ciudadano/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "X-CSRF-TOKEN": this.csrfToken },
      });
      const data = await res.json().catch(() => ({}));
      if (typeof data?.token === "string") this.csrfToken = data.token;
    } catch {
      // Limpia el estado local aunque se corte la red.
    } finally {
      this.authUser.set(null);
      this.savedCards.set([]);
      this.clearOptionalSosData();
      this.authWarn.set(false);
      this.authFeedback.set("Sesión cerrada. Los datos cargados se limpiaron de esta pantalla.");
      this.authLoading.set(false);
    }
  }
  setFilter(f: "todos" | "salud" | "policia" | "bomberos" | "servicios") {
    this.filter.set(f);
    const first = this.filteredPlaces()[0] ?? null;
    this.selectedPlace.set(first);
  }

  clearAllFilters() {
    this.query.set("");
    this.filter.set("todos");
    this.zone.department("", "Todo el Perú");
    this.selectedPlace.set(this.filteredPlaces()[0] ?? null);
  }

  selectPlace(item: EmergencyPlace) {
    this.selectedPlace.set(item);
  }

  routeUrl(item: EmergencyPlace): string {
    const coords = this.userCoords();
    if (coords) {
      return `https://www.google.com/maps/dir/?api=1&origin=${coords.lat},${coords.lng}&destination=${item.lat},${item.lng}&travelmode=driving`;
    }
    return mapsUrl(`${item.name}, ${item.address}, Perú`);
  }

  printContacts() {
    this.printedAt.set(new Date().toLocaleString("es-PE"));
    window.print();
  }

  activateGps() {
    if (!("geolocation" in navigator)) {
      this.gpsWarn.set(true);
      this.gpsFeedback.set("Este navegador no soporta geolocalización GPS.");
      return;
    }
    this.gpsLoading.set(true);
    this.gpsFeedback.set("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.userCoords.set(coords);
        this.gpsActive.set(true);
        this.gpsLoading.set(false);
        this.gpsWarn.set(false);
        const territory = autoDetectTerritory(coords.lat, coords.lng);
        this.detectedTerritory.set(territory);
        this.selectedPlace.set(this.filteredPlaces()[0] ?? null);
        this.gpsFeedback.set(
          `GPS activo (±${Math.round(pos.coords.accuracy)} m). Referencia aproximada: ${territory}. Lista ordenada del más cercano al más lejano.`,
        );
      },
      () => {
        this.gpsLoading.set(false);
        this.gpsWarn.set(true);
        this.gpsFeedback.set(
          "No se pudo obtener el permiso de ubicación. Activa el GPS en tu navegador o usa el filtro por zona.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  shareGpsWhatsApp() {
    const send = (coords: GeoPoint | null) => {
      if (!coords) {
        this.gpsWarn.set(true);
        this.gpsFeedback.set("No se obtuvo tu ubicación. No se compartió ningún dato.");
        return;
      }
      const loc = `https://maps.google.com/?q=${coords.lat},${coords.lng}`;
      const msg = `EMERGENCIA · Ubicación compartida desde Cari-Dad: ${loc} · Teléfonos: 105 PNP | 116 Bomberos | 106 SAMU`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    };
    if (this.userCoords()) {
      send(this.userCoords());
    } else if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (p) => send({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => send(null),
        { timeout: 6000 },
      );
    } else {
      send(null);
    }
  }

  copyPhone(dial: string) {
    navigator.clipboard?.writeText(dial).catch(() => {});
    this.copiedNumber.set(dial);
    setTimeout(() => {
      if (this.copiedNumber() === dial) this.copiedNumber.set("");
    }, 2200);
  }

  toggleVoiceReadout() {
    if (!("speechSynthesis" in window)) return;
    if (this.speaking()) {
      window.speechSynthesis.cancel();
      this.speaking.set(false);
      return;
    }
    const closest = this.filteredPlaces()[0];
    const nearestPhrase =
      this.gpsActive() && closest?.distanceText
        ? ` Punto más cercano en lista: ${closest.name}, a ${closest.distanceText}.`
        : "";
    const text = `Atención. Teléfonos nacionales gratuitos: 105 Policía Nacional, 116 Bomberos, 106 Ambulancia SAMU y 115 Defensa Civil.${nearestPhrase} Mantén la calma, aléjate de cables caídos y sigue las rutas de evacuación oficiales.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "es-PE";
    utter.rate = 0.96;
    utter.onend = () => this.speaking.set(false);
    utter.onerror = () => this.speaking.set(false);
    this.speaking.set(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }

  startVoiceSearch() {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      this.gpsWarn.set(true);
      this.gpsFeedback.set(
        "Tu navegador no admite dictado por voz. Escribe directamente en el buscador.",
      );
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "es-PE";
    rec.interimResults = false;
    this.listening.set(true);
    rec.onresult = (e: any) => {
      this.query.set(e.results?.[0]?.[0]?.transcript || "");
      this.listening.set(false);
    };
    rec.onerror = () => this.listening.set(false);
    rec.onend = () => this.listening.set(false);
    rec.start();
  }

  onDniInput(raw: string) {
    this.dni.set(raw.replace(/\D/g, "").slice(0, 8));
  }

  setQrMode(mode: SosQrMode) {
    this.qrMode.set(mode);
  }

  clearOptionalSosData() {
    this.editingCardId.set(null);
    this.fullName.set("");
    this.dni.set("");
    this.bloodType.set("");
    this.contactName.set("");
    this.contactPhone.set("");
    this.medicalNotes.set("");
    this.addressRef.set("");
    this.qrMode.set("vcard");
  }

  private nearestByType(
    type: "salud" | "policia",
    coords: GeoPoint | null,
    fallback: string,
  ): string {
    const matches = this.places().filter((p) => p.type === type);
    if (!coords || !matches.length) return fallback;
    const kmBetween = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const rad = Math.PI / 180;
      const dLat = (lat2 - lat1) * rad;
      const dLng = (lng2 - lng1) * rad;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };
    let best = matches[0];
    let bestKm = kmBetween(coords.lat, coords.lng, best.lat, best.lng);
    for (const p of matches.slice(1)) {
      const km = kmBetween(coords.lat, coords.lng, p.lat, p.lng);
      if (km < bestKm) {
        best = p;
        bestKm = km;
      }
    }
    const distLabel = bestKm < 1 ? `${Math.round(bestKm * 1000)} m` : `${bestKm.toFixed(1)} km`;
    return `${best.name} (${distLabel}) · ${best.phone}`;
  }

  downloadSosCard() {
    this.cardWarn.set(false);
    const coords = this.userCoords();
    const zoneLabel = coords
      ? this.detectedTerritory() || "Ubicación GPS al generar la ficha"
      : this.hasActiveZone()
        ? this.activeZoneLabel()
        : "Perú · Sin ubicación GPS";
    const baseMapsUrl = coords
      ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
      : mapsUrl(`Hospital y comisaría ${zoneLabel}`);

    const coordsText = coords
      ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
      : "";
    const effectiveRef = this.addressRef().trim();

    const qrUrl = buildEmergencyQrPayload({
      territoryLabel: zoneLabel,
      fullName: this.fullName(),
      dni: this.dni(),
      bloodType: this.bloodType(),
      iceName: this.contactName(),
      icePhone: this.contactPhone(),
      medicalNotes: this.medicalNotes(),
      addressRef: effectiveRef,
      coordsText,
      publicIp: "",
      mapsUrl: baseMapsUrl,
      qrMode: this.qrMode(),
    });

    if (this.qrMode() === "gps" && !coords) {
      this.cardWarn.set(true);
      this.cardFeedback.set("Activa el GPS o cambia el modo del QR a ficha VCARD.");
      return;
    }
    if (new TextEncoder().encode(qrUrl).length > 271) {
      this.cardWarn.set(true);
      this.cardFeedback.set("Acorta los datos opcionales para que quepan en el código QR.");
      return;
    }

    const dataUrl = buildSosLockscreenDataUrl({
      zoneLabel,
      fullName: this.fullName(),
      dni: this.dni(),
      bloodType: this.bloodType(),
      iceName: this.contactName(),
      icePhone: this.contactPhone(),
      medicalNotes: this.medicalNotes(),
      addressRef: effectiveRef,
      coordsText,
      publicIp: "",
      nearestHealth: this.nearestByType("salud", coords, "SAMU 106 (según cobertura)"),
      nearestPolice: this.nearestByType("policia", coords, "Policía Nacional 105"),
      qrUrl,
      qrMode: this.qrMode(),
    });

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "tarjeta-sos-bloqueo-Cari-Dad.png";
    a.click();
    this.cardFeedback.set(
      "Tarjeta SOS descargada. Úsala como fondo de bloqueo para auxilio sin internet.",
    );
  }
}
