import { Catalog } from "../../core/catalog";
import { inject as useCatalog } from "@angular/core";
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
import { RouterLink } from "@angular/router";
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

import { EditorialPhoto } from "../../shared/editorial-photo";
import { CARITAS_URL, caritasArchive } from "../../content/editorial";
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

interface VerifiedOrg {
  id: string;
  name: string;
  legalName: string;
  focus: string;
  description: string;
  url: string;
  accounts: Array<{ label: string; number: string }>;
}

interface DropoffPoint {
  id: string;
  entity: string;
  name: string;
  address: string;
  schedule: string;
  priorityNeeds: string;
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
  selector: "app-donations",
  imports: [FormsModule, RouterLink, EditorialPhoto],
  templateUrl: "./donations.html",
})
export class Donations {
  readonly options = ["canales", "acopio", "verificador", "guia"] as const;
  url = CARITAS_URL;
  photo = caritasArchive;
  gpsMessage = signal("");
  private sanitizer = inject(DomSanitizer);

  isOnline = signal(navigator.onLine);
  tab = signal<"canales" | "acopio" | "verificador" | "guia">("canales");
  impactAmount = signal(50);

  verifyInput = signal("");
  verificationResult = signal<{
    verified: boolean;
    title: string;
    detail: string;
  } | null>(null);

  dropoffGpsActive = signal(false);
  dropoffCoords = signal<GeoPoint | null>(null);
  selectedDropoff = signal<DropoffPoint | null>(null);

  waterLiters = computed(() => Math.round(this.impactAmount() * 0.8));
  foodRations = computed(() => Math.floor(this.impactAmount() / 12.5));
  hygieneSummary = computed(() => Math.floor(this.impactAmount() / 50));
  cat = inject(Catalog);
  get organizations(): VerifiedOrg[] {
    return this.cat.list("org", orgs);
  }
  get dropoffs(): DropoffPoint[] {
    return this.cat.list("point", points);
  }
  campaign = computed(() => this.organizations.find((o) => o.id === "caritas"));
  sortedDropoffs = computed(() => {
    const coords = this.dropoffCoords();
    const list = this.dropoffs.map((p) => {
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
    return list.map((item, idx) => ({
      ...item,
      isClosest:
        this.dropoffGpsActive() && idx === 0 && item.distanceKm !== undefined,
    }));
  });

  dropoffMapUrl = computed(() => {
    const target =
      this.selectedDropoff() || this.sortedDropoffs()[0] || this.dropoffs[0];
    if (!target) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://maps.google.com/maps?q=${encodeURIComponent(`${target.lat},${target.lng}`)}&z=15&output=embed`,
    );
  });

  constructor() {
    effect(() => {
      const list = this.dropoffs;
      this.selectedDropoff.update(
        (prev) => list.find((p) => p.id === prev?.id) ?? list[0] ?? null,
      );
      this.verificationResult.set(null);
    });
  }

  downloadVerifiedQrCard(org: VerifiedOrg) {
    const dataUrl = buildVerifiedDonationDataUrl({
      orgName: org.name,
      legalName: org.focus,
      officialUrl: org.url,
    });

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `portal-${org.id}-Cari-Dad.png`;
    a.click();
  }

  verifyAccount() {
    const clean = this.verifyInput().replace(/[^0-9]/g, "");
    if (clean.length !== 9 || !/^[0-9 -]+$/.test(this.verifyInput())) {
      this.verificationResult.set({
        verified: false,
        title: "Ingresa un número válido",
        detail: "Escribe los nueve dígitos del celular peruano.",
      });
      return;
    }
    for (const org of this.organizations) {
      const hit = org.accounts.find(
        (a) => a.number.replace(/[^0-9]/g, "") === clean,
      );
      if (hit) {
        this.verificationResult.set({
          verified: true,
          title: `Coincide con el dato de ${org.name}`,
          detail: `Confirma la campaña y el destinatario en la web de la entidad antes de pagar.`,
        });
        return;
      }
    }
    this.verificationResult.set({
      verified: false,
      title: "Sin coincidencia",
      detail:
        "Esta comparación no permite determinar si el número es legítimo. Consulta a la organización.",
    });
  }

  activateDropoffGps() {
    this.gpsMessage.set("Consultando ubicación…");
    if (!navigator.geolocation) {
      this.gpsMessage.set("GPS no disponible.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.dropoffCoords.set({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        this.gpsMessage.set("Distancias aproximadas en línea recta.");
        this.dropoffGpsActive.set(true);
        const closest = this.sortedDropoffs()[0];
        if (closest) this.selectedDropoff.set(closest);
      },
      () =>
        this.gpsMessage.set(
          "Sin ubicación. Puedes elegir un punto de la lista.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  dropoffRouteUrl(point: DropoffPoint): string {
    const coords = this.dropoffCoords();
    if (coords) {
      return `https://www.google.com/maps/dir/?api=1&origin=${coords.lat},${coords.lng}&destination=${point.lat},${point.lng}&travelmode=driving`;
    }
    return mapsUrl(`${point.name}, ${point.address}, Perú`);
  }
}

export const orgs: VerifiedOrg[] = [
  {
    id: "caritas",
    name: "Cáritas del Perú",
    focus: "Campaña ante El Niño",
    description: "Consulta qué bienes reciben y cómo coordinar una entrega.",
    url: "https://www.caritas.org.pe/fenomeno-el-nino/",
    legalName: "Campaña ante El Niño",
    accounts: [
      {
        number: "996 379 390",
        label: "Yape o Plin",
      },
    ],
  },
  {
    id: "banco",
    name: "Banco de Alimentos Perú",
    focus: "Apoyo alimentario",
    description:
      "Conoce cómo contribuir al rescate y distribución de alimentos.",
    url: "https://bancodealimentosperu.org/donaciones",
    legalName: "Apoyo alimentario",
    accounts: [],
  },
  {
    id: "cruz",
    name: "Cruz Roja Peruana",
    focus: "Acción humanitaria",
    description:
      "Revisa las alternativas de donación que ofrece la organización.",
    url: "https://www.cruzroja.org.pe/donar/",
    legalName: "Acción humanitaria",
    accounts: [],
  },
  {
    id: "adra",
    name: "ADRA Perú",
    focus: "Voluntariado",
    description:
      "Consulta cómo participar con tu tiempo en actividades solidarias.",
    url: "https://adra.org.pe/voluntariado/",
    legalName: "Voluntariado",
    accounts: [],
  },
];
export const points: DropoffPoint[] = [
  {
    id: "acopio-caritas",
    entity: "Cáritas Trujillo",
    name: "Sede Central Cáritas Trujillo",
    address: "Jr. Mariscal de Orbegoso 675, Centro Histórico, Trujillo",
    schedule: "Lun–Sáb 8:30 a. m. – 6:00 p. m.",
    priorityNeeds:
      "Agua embotellada, arroz, menestras, conservas de pescado y pañales.",
    lat: -8.1128,
    lng: -79.0277,
  },
  {
    id: "acopio-cruz-roja",
    entity: "Cruz Roja Filial La Libertad",
    name: "Local Cruz Roja Peruana · Trujillo",
    address: "Av. Jesús de Nazareth 320, Trujillo",
    schedule: "Lun–Dom 9:00 a. m. – 5:00 p. m.",
    priorityNeeds:
      "Repelente contra mosquitos, alcohol, gasas, jabón y bidones limpios.",
    lat: -8.1068,
    lng: -79.0352,
  },
  {
    id: "acopio-coliseo",
    entity: "Defensa Civil / MPT",
    name: "Coliseo Gran Chimú (Punto Logístico)",
    address: "Av. Manuel Vera Enríquez, Trujillo",
    schedule: "8:00 a. m. – 7:00 p. m. (en activación de emergencia)",
    priorityNeeds:
      "Frazadas, carpas, botas de jebe, palas y alimentos no perecibles.",
    lat: -8.1022,
    lng: -79.0309,
  },
  {
    id: "acopio-porvenir",
    entity: "Parroquia El Buen Pastor · Cáritas",
    name: "Centro de Acopio El Porvenir",
    address: "Av. Pumacahua Cdra. 11, El Porvenir",
    schedule: "9:00 a. m. – 5:00 p. m.",
    priorityNeeds: "Agua potable, leche evaporada, avena y útiles de aseo.",
    lat: -8.0815,
    lng: -79.0028,
  },
  {
    id: "acopio-victor-larco",
    entity: "Defensa Civil Víctor Larco",
    name: "Centro Cívico Víctor Larco Herrera",
    address: "Av. Víctor Larco 1218, Buenos Aires",
    schedule: "8:30 a. m. – 5:30 p. m.",
    priorityNeeds: "Sacos de polipropileno, agua sellada y kits de limpieza.",
    lat: -8.1342,
    lng: -79.0436,
  },
];
