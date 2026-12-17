import {
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { DomSanitizer } from "@angular/platform-browser";
import {
  Api,
  Item,
  Marks,
  ZoneStore,
  limaDate,
  mapsUrl,
  slot,
} from "../../core/api";
import {
  DataState,
  Empty,
  Icon,
  Notice,
  SourceBlock,
  Weather,
} from "../../shared/ui";
import { GeoMap } from "../../shared/geo-map";
import {
  GeoPoint,
  SosWhistle,
  autoDetectTerritory,
  buildEmergencyQrPayload,
  buildSosLockscreenDataUrl,
  SosQrMode,
  buildVerifiedDonationDataUrl,
  formatDistance,
  haversineKm,
} from "../../shared/qr";

const UI = [
  CommonModule,
  FormsModule,
  RouterLink,
  DataState,
  Empty,
  Icon,
  Notice,
  SourceBlock,
];

interface EmergencyPlace {
  id: string;
  type: "salud" | "policia" | "bomberos" | "servicios";
  typeLabel: string;
  district: string;
  name: string;
  address: string;
  phone: string;
  dial: string;
  hours: string;
  notes: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  distanceText?: string;
  isClosest?: boolean;
}

@Component({
  host: {
    "(window:online)": "isOnline.set(true)",
    "(window:offline)": "isOnline.set(false)",
  },
  selector: "app-emergency-contacts",
  imports: UI,
  templateUrl: "./contacts.html",
})
export class Contacts implements OnDestroy {
  zone = inject(ZoneStore);
  private sanitizer = inject(DomSanitizer);
  private whistle = new SosWhistle();

  isOnline = signal(navigator.onLine);
  gpsActive = signal(false);
  gpsLoading = signal(false);
  userCoords = signal<GeoPoint | null>(null);
  detectedTerritory = signal("");
  gpsFeedback = signal("");
  gpsWarn = signal(false);

  filter = signal<"todos" | "salud" | "policia" | "bomberos" | "servicios">(
    "todos",
  );
  query = signal("");
  copiedNumber = signal("");
  selectedPlace = signal<EmergencyPlace | null>(null);

  // Modo SOS / Supervivencia (Descarga rápida en 1 toque + datos opcionales)
  whistleActive = signal(false);
  whistlePhase = signal("SOS");
  speaking = signal(false);
  listening = signal(false);
  showSosCardBuilder = signal(false);
  cardFeedback = signal("");

  fullName = signal("");
  dni = signal("");
  bloodType = signal("");
  iceName = signal("");
  icePhone = signal("");
  medicalNotes = signal("");
  addressRef = signal("");
  publicIp = signal("");
  qrMode = signal<SosQrMode>("vcard");

  hasOptionalSosData = computed(() =>
    Boolean(
      this.fullName().trim() ||
      this.dni().trim() ||
      this.bloodType().trim() ||
      this.iceName().trim() ||
      this.icePhone().trim() ||
      this.medicalNotes().trim(),
    ),
  );

  readonly nationalLines = [
    {
      number: "105",
      dial: "105",
      name: "Policía Nacional (PNP)",
      category: "Seguridad y rescate",
      description:
        "Central de emergencias policiales, patrullaje e intervención inmediata.",
    },
    {
      number: "116",
      dial: "116",
      name: "Bomberos Voluntarios",
      category: "Incendios y derrumbes",
      description:
        "Rescate en estructuras colapsadas, incendios, fugas de gas y cortocircuitos.",
    },
    {
      number: "106",
      dial: "106",
      name: "SAMU Ambulancias",
      category: "Urgencia médica",
      description:
        "Según cobertura local. Atención prehospitalaria y traslado de emergencia en ambulancia.",
    },
    {
      number: "115",
      dial: "115",
      name: "Defensa Civil INDECI",
      category: "Desastres y huaicos",
      description:
        "Orientación oficial ante inundaciones, activación de quebradas y albergues.",
    },
  ];

  readonly places: EmergencyPlace[] = [
    {
      id: "hrdt",
      type: "salud",
      typeLabel: "Hospital Nivel III",
      district: "Trujillo",
      name: "Hospital Regional Docente de Trujillo",
      address: "Av. Mansiche 795, Trujillo",
      phone: "(044) 231581",
      dial: "044231581",
      hours: "Emergencias 24 horas",
      notes:
        "Atención de trauma, dengue con signos de alarma y emergencias críticas.",
      lat: -8.1056,
      lng: -79.0336,
    },
    {
      id: "belen",
      type: "salud",
      typeLabel: "Hospital Nivel III",
      district: "Trujillo",
      name: "Hospital Belén de Trujillo",
      address: "Jr. Bolívar 350, Centro Histórico",
      phone: "(044) 245281",
      dial: "044245281",
      hours: "Emergencias 24 horas",
      notes: "Emergencias generales, pediatría y materno-infantil.",
      lat: -8.1135,
      lng: -79.0298,
    },
    {
      id: "lazarte",
      type: "salud",
      typeLabel: "Hospital EsSalud",
      district: "Trujillo",
      name: "Hospital Víctor Lazarte Echegaray",
      address: "Prolongación Unión 1350, Trujillo",
      phone: "(044) 216119",
      dial: "044216119",
      hours: "Emergencias 24 horas",
      notes: "Emergencias médicas para asegurados y urgencias vitales.",
      lat: -8.1089,
      lng: -79.0152,
    },
    {
      id: "posta-porvenir",
      type: "salud",
      typeLabel: "Hospital Distrital",
      district: "El Porvenir",
      name: "Hospital Distrital Santa Isabel",
      address: "Av. Pumacahua 1250, El Porvenir",
      phone: "(044) 401218",
      dial: "044401218",
      hours: "24 horas",
      notes: "Primera respuesta médica cerca de la quebrada San Ildefonso.",
      lat: -8.0812,
      lng: -79.0021,
    },
    {
      id: "posta-esperanza",
      type: "salud",
      typeLabel: "Hospital Distrital",
      district: "La Esperanza",
      name: "Hospital Distrital Jerusalén",
      address: "Av. Egipto Cdra. 4, La Esperanza",
      phone: "(044) 271492",
      dial: "044271492",
      hours: "24 horas",
      notes: "Atención médica de urgencia y descarte febril de dengue.",
      lat: -8.0758,
      lng: -79.0448,
    },
    {
      id: "pnp-ayacucho",
      type: "policia",
      typeLabel: "Comisaría PNP",
      district: "Trujillo",
      name: "Comisaría PNP Ayacucho (Centro)",
      address: "Jr. Ayacucho 410, Trujillo",
      phone: "(044) 291437",
      dial: "044291437",
      hours: "24 horas",
      notes:
        "Seguridad ciudadana y apoyo ante emergencias en el centro de Trujillo.",
      lat: -8.1112,
      lng: -79.0265,
    },
    {
      id: "pnp-noria",
      type: "policia",
      typeLabel: "Comisaría PNP",
      district: "Trujillo",
      name: "Comisaría PNP La Noria",
      address: "Av. Villarreal Cdra. 6, La Noria",
      phone: "(044) 217491",
      dial: "044217491",
      hours: "24 horas",
      notes: "Patrullaje sectorial y coordinación de auxilio en zona este.",
      lat: -8.1149,
      lng: -79.0128,
    },
    {
      id: "pnp-victor-larco",
      type: "policia",
      typeLabel: "Comisaría PNP",
      district: "Víctor Larco",
      name: "Comisaría PNP Buenos Aires",
      address: "Av. Víctor Larco 1620, Buenos Aires",
      phone: "(044) 285212",
      dial: "044285212",
      hours: "24 horas",
      notes: "Auxilio en borde costero, oleajes anómalos y evacuación.",
      lat: -8.1388,
      lng: -79.0475,
    },
    {
      id: "pnp-porvenir",
      type: "policia",
      typeLabel: "Comisaría PNP",
      district: "El Porvenir",
      name: "Comisaría PNP Sánchez Carrión",
      address: "Calle Micaela Bastidas 820, El Porvenir",
      phone: "(044) 400311",
      dial: "044400311",
      hours: "24 horas",
      notes:
        "Primera línea de alerta y evacuación por activación de quebradas.",
      lat: -8.0825,
      lng: -79.0005,
    },
    {
      id: "bomberos-26",
      type: "bomberos",
      typeLabel: "Compañía de Bomberos",
      district: "Trujillo",
      name: "Cía. Bomberos Salvadora Trujillo N.° 26",
      address: "Av. España 505, Trujillo",
      phone: "(044) 233333",
      dial: "044233333",
      hours: "24 horas",
      notes:
        "Rescate vehicular, incendios urbanos y cables energizados caídos.",
      lat: -8.1139,
      lng: -79.0235,
    },
    {
      id: "bomberos-177",
      type: "bomberos",
      typeLabel: "Compañía de Bomberos",
      district: "El Porvenir",
      name: "Cía. Bomberos El Porvenir N.° 177",
      address: "Av. Sánchez Carrión, El Porvenir",
      phone: "(044) 402116",
      dial: "044402116",
      hours: "24 horas",
      notes: "Rescate en inundaciones, lodo y derrumbes en sector norte-este.",
      lat: -8.084,
      lng: -79.004,
    },
    {
      id: "hidrandina",
      type: "servicios",
      typeLabel: "Riesgo Eléctrico",
      district: "La Libertad",
      name: "Hidrandina · Emergencias Eléctricas",
      address: "Jr. San Martín 831, Trujillo",
      phone: "0800-1-0027",
      dial: "080010027",
      hours: "24 horas · Línea gratuita",
      notes:
        "Reporta cables caídos, postes inclinados o chispazos. Mantente a 10 metros.",
      lat: -8.1101,
      lng: -79.0291,
    },
    {
      id: "sedalib",
      type: "servicios",
      typeLabel: "Agua y Alcantarillado",
      district: "Trujillo",
      name: "Sedalib · Emergencias de Desagüe",
      address: "Av. Federico Villarreal 1300, Trujillo",
      phone: "(044) 480555",
      dial: "044480555",
      hours: "24 horas",
      notes:
        "Reporta buzones sin tapa, colapso de desagües y aniegos contaminados.",
      lat: -8.1162,
      lng: -79.0079,
    },
  ];

  sortedPlaces = computed(() => {
    const coords = this.userCoords();
    const list = this.places.map((p) => {
      if (!coords)
        return {
          ...p,
          distanceKm: undefined,
          distanceText: "",
          isClosest: false,
        };
      const km = haversineKm(coords.lat, coords.lng, p.lat, p.lng);
      return {
        ...p,
        distanceKm: km,
        distanceText: formatDistance(km),
        isClosest: false,
      };
    });
    if (coords) {
      list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  });

  filteredPlaces = computed(() => {
    const f = this.filter();
    const q = this.query().trim().toLowerCase();
    const items = this.sortedPlaces().filter((p) => {
      const matchType = f === "todos" || p.type === f;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.typeLabel.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
    return items.map((item, idx) => ({
      ...item,
      isClosest: this.gpsActive() && idx === 0 && item.distanceKm !== undefined,
    }));
  });

  filterGuidance = computed(() => {
    const f = this.filter();
    if (f === "servicios")
      return "Qué informar al llamar: indica la calle exacta, referencia de esquina y código del poste o estado del buzón sin tapa. Nunca pises charcos cerca de cables caídos.";
    if (f === "salud")
      return "Acude de inmediato al hospital más cercano si hay fiebre alta con dolor abdominal intenso, vómitos persistentes o sangrado (signos de alarma de dengue).";
    if (f === "policia")
      return "Al llamar al 105 o a la comisaría más cercana, indica distrito, referencia visible y si hay vías bloqueadas o personas aisladas.";
    if (f === "bomberos")
      return "Corta la llave térmica general si entra agua a tu vivienda y aléjate de paredes húmedas o postes inclinados.";
    return "";
  });

  mapEmbedUrl = computed(() => {
    const target =
      this.selectedPlace() || this.filteredPlaces()[0] || this.places[0];
    const query = `${target.lat},${target.lng}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`,
    );
  });

  constructor() {
    inject(ActivatedRoute).queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.setFilter(params.get("categoria") === "salud" ? "salud" : "todos");
    });
  }

  ngOnDestroy() {
    this.whistle.stop();
    window.speechSynthesis?.cancel();
  }

  setFilter(f: "todos" | "salud" | "policia" | "bomberos" | "servicios") {
    this.filter.set(f);
    const first = this.filteredPlaces()[0];
    if (first) this.selectedPlace.set(first);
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
        const closest = this.filteredPlaces()[0];
        if (closest) this.selectedPlace.set(closest);
        this.gpsFeedback.set(
          `GPS activo (±${Math.round(pos.coords.accuracy)} m). Referencia aproximada: ${territory}. Lista ordenada del más cercano al más lejano.`,
        );
      },
      () => {
        this.gpsLoading.set(false);
        this.gpsWarn.set(true);
        this.gpsFeedback.set(
          "No se pudo obtener el permiso de ubicación. Activa el GPS en tu navegador o consulta el directorio manualmente.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  shareGpsWhatsApp() {
    const send = (coords: GeoPoint | null) => {
      if (!coords) {
        this.gpsWarn.set(true);
        this.gpsFeedback.set(
          "No se obtuvo tu ubicación. No se compartió ningún dato.",
        );
        return;
      }
      const z = "GPS";
      const loc = coords
        ? `https://maps.google.com/?q=${coords.lat},${coords.lng}`
        : `Zona: ${z}`;
      const msg = `🚨 EMERGENCIA · Ubicación compartida desde Cari-Dad (${z}): ${loc} · Teléfonos: 105 PNP | 116 Bomberos | 106 SAMU`;
      window.open(
        `https://wa.me/?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener",
      );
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

  copyPhone(dial: string, label: string) {
    navigator.clipboard?.writeText(dial).catch(() => {});
    this.copiedNumber.set(dial);
    setTimeout(() => {
      if (this.copiedNumber() === dial) this.copiedNumber.set("");
    }, 2200);
  }

  toggleSosWhistle() {
    if (this.whistleActive()) {
      this.whistle.stop();
      this.whistleActive.set(false);
    } else {
      this.whistleActive.set(true);
      this.whistle.start((phase: string) => this.whistlePhase.set(phase));
    }
  }

  toggleVoiceReadout() {
    if (!("speechSynthesis" in window)) return;
    if (this.speaking()) {
      window.speechSynthesis.cancel();
      this.speaking.set(false);
      return;
    }
    const closest = this.filteredPlaces()[0];
    const distPhrase = closest?.distanceText
      ? `, ubicado ${closest.distanceText} de tu posición`
      : "";
    const text = `Atención. Teléfonos nacionales gratuitos: 105 Policía Nacional, 116 Bomberos, 106 Ambulancia SAMU y 115 Defensa Civil. Mantén la calma, aléjate de cables caídos y sigue las rutas de evacuación oficiales.`;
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
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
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
      const spoken = e.results?.[0]?.[0]?.transcript || "";
      this.query.set(spoken);
      this.listening.set(false);
    };
    rec.onerror = () => this.listening.set(false);
    rec.onend = () => this.listening.set(false);
    rec.start();
  }

  persistSosField(key: string, value: string, setter: (v: string) => void) {
    setter(value);
  }

  onDniInput(raw: string) {
    const clean = raw.replace(/\D/g, "").slice(0, 8);
    this.persistSosField("dni", clean, (v) => this.dni.set(v));
  }

  setQrMode(mode: SosQrMode) {
    this.qrMode.set(mode);
  }

  clearOptionalSosData() {
    this.fullName.set("");
    this.dni.set("");
    this.bloodType.set("");
    this.iceName.set("");
    this.icePhone.set("");
    this.medicalNotes.set("");
    this.addressRef.set("");
    this.qrMode.set("vcard");
  }

  downloadSosCard() {
    const health = this.sortedPlaces().find((p) => p.type === "salud");
    const police = this.sortedPlaces().find((p) => p.type === "policia");
    const coords = this.userCoords();
    const zoneLabel = coords
      ? "Ubicación GPS al generar la ficha"
      : "Perú · Sin ubicación GPS";
    const baseMapsUrl = coords
      ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
      : mapsUrl(`Hospital y comisaría ${zoneLabel}`);

    const coordsText = coords
      ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
      : "";
    const effectiveRef = this.addressRef().trim();
    const currentIp = this.publicIp().trim();

    const qrUrl = buildEmergencyQrPayload({
      territoryLabel: zoneLabel,
      fullName: this.fullName(),
      dni: this.dni(),
      bloodType: this.bloodType(),
      iceName: this.iceName(),
      icePhone: this.icePhone(),
      medicalNotes: this.medicalNotes(),
      addressRef: effectiveRef,
      coordsText,
      publicIp: currentIp,
      mapsUrl: baseMapsUrl,
      qrMode: this.qrMode(),
    });

    if (this.qrMode() === "gps" && !coords) {
      alert("Activa el GPS o elige la ficha de contacto.");
      return;
    }
    if (new TextEncoder().encode(qrUrl).length > 271) {
      alert("Acorta los datos para que quepan en el QR.");
      return;
    }
    const dataUrl = buildSosLockscreenDataUrl({
      zoneLabel,
      fullName: this.fullName(),
      dni: this.dni(),
      bloodType: this.bloodType(),
      iceName: this.iceName(),
      icePhone: this.icePhone(),
      medicalNotes: this.medicalNotes(),
      addressRef: effectiveRef,
      coordsText,
      publicIp: currentIp,
      nearestHealth: "SAMU 106 (según cobertura)",
      nearestPolice: "Policía Nacional 105",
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

// ==============================================================================
// MÓDULO DE DONACIONES: ZERO-CUSTODY 2.0 + CALCULADORA + QR PNG + ACOPIO GPS
// ==============================================================================
