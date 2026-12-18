import { DatePipe } from "@angular/common";
import { Component, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal, viewChild } from "@angular/core";
import { RouterLink } from "@angular/router";
import * as L from "leaflet";
import { CategoryId, CommunityService, Post, categoryOf } from "../../core/community";
import { formatDistance, haversineKm } from "../../shared/qr";
import { DEFAULT_PLACES, EmergencyPlace } from "../contacts/contacts";

const RISK: CategoryId[] = ["inundacion", "deslizamiento", "vias"];
const DAYS = 7;

/** Ruta a pie con OpenStreetMap (sin clave): abre el mapa con el trazado. */
export function walkingRoute(from: { lat: number; lng: number }, to: { lat: number; lng: number }): string {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${from.lat},${from.lng};${to.lat},${to.lng}`;
}

@Component({
  imports: [RouterLink, DatePipe],
  template: `
    <header class="cd-page-heading">
      <h1>Evacuación y puntos de ayuda</h1>
      <p class="lead">
        Mira dónde está la ayuda más cercana y qué zonas la comunidad reporta como peligrosas. Úsalo para planear tu ruta antes de que llueva.
      </p>
    </header>

    <p class="ev-warn" role="note">
      <strong>Información referencial.</strong> Los puntos de ayuda son un directorio piloto de Trujillo, con datos por confirmar. Los avisos de la comunidad no son oficiales. En una emergencia, sigue las indicaciones de INDECI, Defensa Civil y tu municipalidad, y llama al número de emergencia.
    </p>

    <section class="panel ev-tools" aria-label="Tu ubicación">
      <button type="button" class="btn-primary" (click)="locate()" [disabled]="locating()">
        {{ locating() ? "Buscando tu ubicación…" : me() ? "Actualizar mi ubicación" : "Usar mi ubicación" }}
      </button>
      <p role="status" class="ev-status">{{ status() }}</p>
    </section>

    <section class="panel" aria-labelledby="ev-map-title">
      <h2 id="ev-map-title">Mapa de ayuda y zonas a evitar</h2>
      <div #mapHost class="ev-map" role="region" aria-label="Mapa de puntos de ayuda y zonas de riesgo reportadas"></div>
      <ul class="ev-legend" aria-label="Leyenda">
        <li><span class="ev-dot ev-help"></span> Punto de ayuda (hospital, bomberos, comisaría)</li>
        <li><span class="ev-dot ev-risk"></span> Zona a evitar reportada por la comunidad (últimos {{ days }} días)</li>
        <li><span class="ev-dot ev-me"></span> Tu ubicación</li>
      </ul>
      @if (tileError()) {
        <p class="ev-warn" role="status">No se cargó el mapa base (sin conexión). La lista de abajo sigue disponible.</p>
      }
    </section>

    <div class="cd-two">
      <section class="panel" aria-labelledby="ev-help-title">
        <h2 id="ev-help-title">{{ me() ? "Ayuda más cercana a ti" : "Puntos de ayuda en Trujillo" }}</h2>
        <ul class="ev-list">
          @for (p of nearest(); track p.id) {
            <li>
              <strong>{{ p.name }}</strong>
              <span>{{ p.typeLabel }}{{ p.distanceText ? " · " + p.distanceText : "" }}</span>
              <span>{{ p.address }} · {{ p.phone }}</span>
              @if (me(); as m) {
                <a [href]="route(m, p)" target="_blank" rel="noopener noreferrer">Ver ruta a pie<span class="sr-only"> hacia {{ p.name }} (abre una pestaña nueva)</span></a>
              }
            </li>
          }
        </ul>
        <p class="ev-note">Teléfonos y horarios por confirmar con cada establecimiento. <a routerLink="/contactos">Ver todos los contactos</a>.</p>
      </section>

      <section class="panel" aria-labelledby="ev-risk-title">
        <h2 id="ev-risk-title">Zonas a evitar según la comunidad</h2>
        @if (risks().length) {
          <ul class="ev-list">
            @for (r of risks(); track r.post.id) {
              <li>
                <strong>{{ cat(r.post).glyph }} {{ r.post.title }}</strong>
                <span>{{ cat(r.post).label }} · {{ r.post.place }}{{ r.distanceText ? " · " + r.distanceText : "" }}</span>
                <span>{{ r.post.created | date: "d MMM, h:mm a" }}{{ r.post.example ? " · ejemplo de demostración" : "" }}</span>
              </li>
            }
          </ul>
        } @else {
          <p>No hay reportes de inundación, huaico o vías bloqueadas en los últimos {{ days }} días.</p>
        }
        <p class="ev-note">Son reportes ciudadanos sin verificar. <a routerLink="/comunidad">Ver y publicar en Comunidad</a>.</p>
      </section>
    </div>

    <section class="panel" aria-labelledby="ev-plan-title">
      <h2 id="ev-plan-title">Tu plan de evacuación en 4 pasos</h2>
      <ol class="ev-steps">
        <li>Elige con tu familia un <strong>punto de encuentro</strong> fuera de la zona inundable y anótalo.</li>
        <li>Recorre a pie la ruta hasta ese punto y revisa el <strong>punto de ayuda más cercano</strong> en el mapa.</li>
        <li>Prepara tu <a routerLink="/prevencion/mochila">mochila de emergencia</a> y guarda tu <a routerLink="/contactos">tarjeta SOS</a>.</li>
        <li>Si te piden evacuar, salir pronto es lo más seguro. No cruces ríos ni quebradas con agua.</li>
      </ol>
      <h3>Albergues y planos oficiales</h3>
      <p>
        Todavía no tenemos una lista oficial de albergues cargada: no publicamos lugares que no podamos citar. Consulta los albergues activos y las rutas vigentes en tu municipalidad y en Defensa Civil (INDECI), y revisa los
        <a routerLink="/prevencion/mapas">planos oficiales de inundación y evacuación</a>.
      </p>
    </section>
  `,
})
export class Evacuation implements OnInit, OnDestroy {
  private readonly community = inject(CommunityService);
  protected readonly days = DAYS;
  protected readonly cat = (p: Post) => categoryOf(p.category);
  protected readonly route = walkingRoute;
  protected readonly me = signal<{ lat: number; lng: number } | null>(null);
  protected readonly locating = signal(false);
  protected readonly status = signal("");
  protected readonly tileError = signal(false);

  private readonly places = DEFAULT_PLACES.filter((p) => p.type !== "servicios");
  protected readonly nearest = computed(() => {
    const m = this.me();
    const list = this.places.map((p: EmergencyPlace) => {
      if (!m) return { ...p };
      const km = haversineKm(m.lat, m.lng, p.lat, p.lng);
      return { ...p, distanceKm: km, distanceText: formatDistance(km) };
    });
    if (m) list.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    else list.sort((a, b) => (a.type === "salud" ? 0 : 1) - (b.type === "salud" ? 0 : 1));
    return list.slice(0, 6);
  });
  protected readonly risks = computed(() => {
    const since = Date.now() - DAYS * 86_400_000;
    const m = this.me();
    return this.community
      .posts()
      .filter((p) => RISK.includes(p.category) && p.status !== "Oculto" && (p.created >= since || p.example))
      .map((post) => {
        const km = m ? haversineKm(m.lat, m.lng, post.lat, post.lng) : undefined;
        return { post, km, distanceText: km === undefined ? "" : formatDistance(km) };
      })
      .sort((a, b) => (a.km ?? 0) - (b.km ?? 0) || b.post.created - a.post.created)
      .slice(0, 8);
  });

  private readonly mapHost = viewChild<ElementRef<HTMLDivElement>>("mapHost");
  private map?: L.Map;
  private readonly layer = L.layerGroup();
  private observer?: ResizeObserver;

  constructor() {
    effect(() => {
      const host = this.mapHost()?.nativeElement;
      if (host && !this.map) this.createMap(host);
    });
    effect(() => {
      const places = this.nearest();
      const risks = this.risks();
      const m = this.me();
      if (this.map) this.draw(places, risks, m);
    });
  }

  ngOnInit() {
    void this.community.init();
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    this.map?.remove();
    this.map = undefined;
  }

  private createMap(host: HTMLDivElement) {
    const map = (this.map = L.map(host, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }));
    map.attributionControl.setPrefix("Leaflet");
    const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 18,
    });
    tiles.on("tileerror", () => this.tileError.set(true));
    tiles.addTo(map);
    this.layer.addTo(map);
    map.setView([-8.11, -79.03], 12);
    this.observer = new ResizeObserver(() => this.map?.invalidateSize());
    this.observer.observe(host);
    this.draw(this.nearest(), this.risks(), this.me());
  }

  private draw(places: ReturnType<Evacuation["nearest"]>, risks: ReturnType<Evacuation["risks"]>, me: { lat: number; lng: number } | null) {
    if (!this.map) return;
    this.layer.clearLayers();
    const pts: [number, number][] = [];
    for (const p of places) {
      L.marker([p.lat, p.lng], {
        title: p.name,
        keyboard: true,
        icon: L.divIcon({ className: "ev-pin ev-pin-help", html: "<span>＋</span>", iconSize: [28, 28], iconAnchor: [14, 14] }),
      })
        .bindPopup(`<strong>${esc(p.name)}</strong><br>${esc(p.typeLabel)}<br>${esc(p.phone)}`)
        .addTo(this.layer);
      pts.push([p.lat, p.lng]);
    }
    for (const r of risks) {
      L.circle([r.post.lat, r.post.lng], { radius: 350, color: "#b23a48", fillColor: "#b23a48", fillOpacity: 0.25, weight: 2 })
        .bindPopup(`<strong>${esc(r.post.title)}</strong><br>${esc(this.cat(r.post).label)} · ${esc(r.post.place)}<br><em>Reporte ciudadano sin verificar</em>`)
        .addTo(this.layer);
      pts.push([r.post.lat, r.post.lng]);
    }
    if (me) {
      L.marker([me.lat, me.lng], {
        title: "Tu ubicación",
        keyboard: false,
        icon: L.divIcon({ className: "ev-pin ev-pin-me", html: "<span></span>", iconSize: [20, 20], iconAnchor: [10, 10] }),
      }).addTo(this.layer);
      pts.push([me.lat, me.lng]);
    }
    if (pts.length) this.map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 14 });
  }

  protected locate() {
    if (!("geolocation" in navigator)) {
      this.status.set("Este navegador no permite ubicarte. Puedes usar la lista y el mapa sin ubicación.");
      return;
    }
    this.locating.set(true);
    this.status.set("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.me.set({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        this.locating.set(false);
        this.status.set(`Ubicación encontrada (±${Math.round(pos.coords.accuracy)} m). Ordenamos todo del más cercano al más lejano. Tu ubicación no se envía a ningún servidor.`);
      },
      () => {
        this.locating.set(false);
        this.status.set("No pudimos obtener tu ubicación. Revisa el permiso del navegador; mientras tanto puedes usar la lista y el mapa.");
      },
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 },
    );
  }
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
