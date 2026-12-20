import { DatePipe } from "@angular/common";
import { Component, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import * as L from "leaflet";
import {
  CATEGORIES,
  CategoryId,
  CommunityService,
  FLAG_LABELS,
  Post,
  applyFilters,
  categoryOf,
  detectAlerts,
  findSimilar,
  flagsOf,
  localSummary,
} from "../../core/community";

@Component({providers:[CommunityService],
  imports: [FormsModule, DatePipe],
  templateUrl: "./community.html",
})
export class Community implements OnInit, OnDestroy {
  protected readonly managing=location.pathname==="/admin/comunidad";protected readonly service = inject(CommunityService);
  protected readonly categories = CATEGORIES;
  protected readonly categoryOf = categoryOf;
  protected readonly flagsOf = flagsOf;
  protected readonly flagLabel = (f: string) => FLAG_LABELS[f] ?? f;

  protected readonly active = signal<Set<CategoryId>>(new Set(CATEGORIES.map((c) => c.id)));
  protected readonly from = signal("");
  protected readonly to = signal("");
  protected readonly query = signal("");
  protected readonly selected = signal<string | null>(null);

  protected readonly visible = computed(() =>
    applyFilters(this.service.posts().filter((p) => p.status !== "Oculto" || this.service.admin()), {
      categories: this.active(),
      from: this.from(),
      to: this.to(),
      q: this.query(),
    }),
  );
  protected readonly counts = computed(() => {
    const m = new Map<string, number>();
    for (const p of this.service.posts()) m.set(p.category, (m.get(p.category) ?? 0) + 1);
    return m;
  });

  protected readonly alerts = computed(() => detectAlerts(this.service.posts()));

  // Resumen de lo que se ve en el mapa
  protected readonly aiSummary = signal<{ key: string; text: string } | null>(null);
  protected readonly summarizing = signal(false);
  protected readonly summaryKey = computed(() => this.visible().map((p) => p.id).join(","));
  protected readonly summary = computed(() => {
    const ai = this.aiSummary();
    if (ai && ai.key === this.summaryKey()) return { text: ai.text, ai: true };
    return { text: localSummary(this.visible()), ai: false };
  });
  protected async askSummary() {
    if (this.summarizing()) return;
    const key = this.summaryKey();
    const names = CATEGORIES.filter((c) => this.active().has(c.id)).length < CATEGORIES.length;
    this.summarizing.set(true);
    this.message.set("");
    try {
      const r = await this.service.summarize(names ? "vista filtrada" : "todo el país", this.visible());
      if (r.source === "ia") this.aiSummary.set({ key, text: r.text });
      else this.message.set("La IA no está disponible ahora; se muestra el resumen automático.");
    } finally {
      this.summarizing.set(false);
    }
  }

  // Formulario de publicación
  protected readonly composing = signal(false);
  protected readonly picking = signal(false);
  protected readonly pin = signal<{ lat: number; lng: number } | null>(null);
  protected readonly sending = signal(false);
  protected readonly message = signal("");
  protected readonly locating = signal(false);
  protected readonly suggestion = signal<{ category: CategoryId; source: "ia" | "reglas" } | null>(null);
  protected readonly draftText = signal({ title: "", body: "" });
  protected readonly similar = computed(() => {
    const pin = this.pin();
    const d = this.draftText();
    if (!this.composing() || !pin || d.body.trim().length < 12) return [];
    return findSimilar({ ...d, lat: pin.lat, lng: pin.lng }, this.service.posts());
  });
  protected syncDraft() {
    this.draftText.set({ title: this.draft.title, body: this.draft.body });
  }
  protected draft = { title: "", body: "", alias: "", place: "", category: "" as CategoryId | "" };
  protected replyDraft: Record<string, { alias: string; body: string }> = {};

  private readonly mapHost = viewChild<ElementRef<HTMLDivElement>>("mapHost");
  private map?: L.Map;
  private layer = L.layerGroup();
  private pinMarker?: L.Marker;
  private observer?: ResizeObserver;
  protected readonly tileError = signal(false);

  constructor() {
    effect(() => {
      const host = this.mapHost()?.nativeElement;
      if (host && !this.map) this.createMap(host);
    });
    effect(() => {
      const list = this.visible();
      const selected = this.selected();
      if (this.map) this.drawMarkers(list, selected);
    });
    effect(() => {
      const p = this.pin();
      if (!this.map) return;
      this.pinMarker?.remove();
      this.pinMarker = undefined;
      if (p) {
        this.pinMarker = L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: "cm-pin", html: "<span>📌</span>", iconSize: [34, 34], iconAnchor: [17, 32] }),
          keyboard: false,
        }).addTo(this.map);
      }
    });
  }

  ngOnInit() {
    void this.service.init();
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
    map.setView([-9.2, -75.0], 5);
    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!this.picking()) return;
      this.pin.set({ lat: e.latlng.lat, lng: e.latlng.lng });
      this.picking.set(false);
    });
    this.observer = new ResizeObserver(() => map.invalidateSize());
    this.observer.observe(host);
  }

  private drawMarkers(list: Post[], selected: string | null) {
    this.layer.clearLayers();
    for (const p of list) {
      const c = categoryOf(p.category);
      const icon = L.divIcon({
        className: "cm-marker-wrap",
        html: `<span class="cm-marker${p.id === selected ? " is-selected" : ""}${p.status === "Oculto" ? " is-hidden" : ""}" style="--c:${c.color}">${c.glyph}</span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const m = L.marker([p.lat, p.lng], { icon, title: `${c.label}: ${p.title}`, keyboard: true });
      const tip = document.createElement("span");
      tip.textContent = `${c.label} · ${p.title}`;
      m.bindTooltip(tip);
      m.on("click", () => this.focusPost(p.id, false));
      this.layer.addLayer(m);
    }
  }

  protected focusPost(id: string, fly = true) {
    this.selected.set(id);
    const p = this.service.posts().find((x) => x.id === id);
    if (fly && p && this.map) this.map.flyTo([p.lat, p.lng], Math.max(this.map.getZoom(), 11), { duration: 0.6 });
    setTimeout(() => document.getElementById("post-" + id)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 0);
  }

  protected fitAll() {
    const list = this.visible();
    if (!this.map || !list.length) return;
    this.map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40], maxZoom: 12 });
  }

  protected toggle(id: CategoryId) {
    this.active.update((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  protected only(id: CategoryId) {
    this.active.set(new Set([id]));
  }
  protected all() {
    this.active.set(new Set(CATEGORIES.map((c) => c.id)));
  }
  protected clearFilters() {
    this.all();
    this.from.set("");
    this.to.set("");
    this.query.set("");
  }
  protected readonly filtered = computed(
    () => this.active().size < CATEGORIES.length || !!this.from() || !!this.to() || !!this.query(),
  );

  // —— Publicar ——
  protected startPicking() {
    this.picking.set(true);
    this.message.set("");
    document.getElementById("cm-map")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  protected locate() {
    if (!navigator.geolocation) {
      this.message.set("Tu navegador no permite ubicarte. Toca el mapa para marcar el lugar.");
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.locating.set(false);
        this.pin.set({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        this.map?.flyTo([pos.coords.latitude, pos.coords.longitude], 13, { duration: 0.6 });
      },
      () => {
        this.locating.set(false);
        this.message.set("No se pudo obtener tu ubicación. Toca el mapa para marcar el lugar.");
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }
  protected async suggest() {
    this.syncDraft();
    if (!this.draft.body.trim()) return;
    this.suggestion.set(await this.service.suggest(this.draft.title, this.draft.body));
  }
  protected useSuggestion() {
    const s = this.suggestion();
    if (s) this.draft.category = s.category;
  }
  protected readonly inPeru = (p: { lat: number; lng: number }) =>
    p.lat >= -19 && p.lat <= 0.5 && p.lng >= -82 && p.lng <= -68;

  protected async publish() {
    const pin = this.pin();
    const d = this.draft;
    if (!d.title.trim() || !d.body.trim()) {
      this.message.set("Escribe un título y cuenta qué ocurre.");
      return;
    }
    if (!pin) {
      this.message.set("Marca el lugar en el mapa o usa tu ubicación.");
      return;
    }
    if (!this.inPeru(pin)) {
      this.message.set("El lugar debe estar dentro del Perú.");
      return;
    }
    this.sending.set(true);
    try {
      const held = await this.service.publish({
        category: d.category, title: d.title.trim(), body: d.body.trim(),
        alias: d.alias.trim(), place: d.place.trim(), lat: pin.lat, lng: pin.lng,
      });
      this.draft = { title: "", body: "", alias: d.alias, place: "", category: "" };
      this.pin.set(null);
      this.suggestion.set(null);
      this.composing.set(false);
      this.message.set(
        held
          ? "Recibimos tu publicación. Quedó en revisión porque parece incluir datos personales o lenguaje ofensivo; un moderador la revisará."
          : "Publicado. Gracias por avisar a tu comunidad.",
      );
      this.clearFilters();
    } catch {
      this.message.set("No se pudo publicar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      this.sending.set(false);
    }
  }

  protected draftFor(id: string) {
    return (this.replyDraft[id] ??= { alias: "", body: "" });
  }
  protected async reply(p: Post) {
    const d = this.draftFor(p.id);
    if (!d.body.trim()) return;
    try {
      const held = await this.service.reply(p, d.alias.trim(), d.body.trim());
      d.body = "";
      if (held) this.message.set("Tu respuesta quedó en revisión porque parece incluir datos personales o lenguaje ofensivo.");
    } catch {
      this.message.set("No se pudo enviar la respuesta. Inténtalo de nuevo.");
    }
  }

  // —— Moderación ——
  protected async moderate(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      this.message.set("No se pudo guardar el cambio. Vuelve a iniciar sesión en Gestión e inténtalo otra vez.");
    }
  }
  protected hide(p: Post) {
    return this.moderate(() => this.service.setStatus(p, p.status === "Oculto" ? "Publicado" : "Oculto"));
  }
  protected recategorize(p: Post, id: string) {
    return this.moderate(() => this.service.setCategory(p, id as CategoryId));
  }
  protected remove(p: Post) {
    if (!confirm("¿Eliminar esta publicación para siempre?")) return;
    return this.moderate(() => this.service.remove(p));
  }
}
