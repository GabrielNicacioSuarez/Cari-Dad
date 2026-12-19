import {Catalog} from "../../core/catalog";
import {inject as useCatalog} from "@angular/core";
import { DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, effect, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Icon } from "../../shared/ui";
import { CATEGORIES, CategoryId, CommunityService, categoryOf } from "../../core/community";
import {
  CITIES,
  CityWeather,
  Condition,
  Region,
  WeatherService,
  comfortOf,
  conditionOf,
  describe,
} from "../../core/weather";

type Sort = "name" | "hot" | "cold" | "rain";

@Component({
  imports: [FormsModule, DecimalPipe, Icon, RouterLink],
  templateUrl: "./weather.html",
})
export class Weather implements OnInit {
  cat=inject(Catalog);
  featured=computed(()=>CITIES.find(c=>c.id===this.cat.one("weather")?.city));
  protected readonly service = inject(WeatherService);
  private readonly community = inject(CommunityService);
  protected readonly cities = CITIES;
  protected readonly describe = describe;
  protected readonly comfortOf = comfortOf;

  protected readonly query = signal("");
  protected readonly region = signal<Region | "">("");
  protected readonly condition = signal<Condition | "">("");
  protected readonly sort = signal<Sort>("name");

  protected readonly regions: Region[] = ["Costa", "Sierra", "Selva"];
  protected readonly conditions: { value: Condition; label: string }[] = [
    { value: "sunny", label: "Soleado" },
    { value: "cloudy", label: "Nublado" },
    { value: "rain", label: "Lluvia" },
    { value: "storm", label: "Tormenta" },
    { value: "fog", label: "Neblina" },
  ];

  /** Ciudades que cumplen la búsqueda y los filtros; solo se filtra por tiempo si ya hay datos. */
  protected readonly results = computed(() => {
    const text = normalize(this.query());
    const all = this.service.byCity();
    let list = CITIES.filter(
      (c) =>
        (!text || normalize(`${c.name} ${c.department}`).includes(text)) &&
        (!this.region() || c.region === this.region()),
    );
    const wanted = this.condition();
    if (wanted) list = list.filter((c) => all[c.id] && conditionOf(all[c.id].current.code) === wanted);
    const apparent = (id: string, fallback: number) => all[id]?.current.apparent ?? fallback;
    const rain = (id: string) => all[id]?.days[0]?.rainChance ?? -1;
    switch (this.sort()) {
      case "hot":
        return [...list].sort((a, b) => apparent(b.id, -99) - apparent(a.id, -99));
      case "cold":
        return [...list].sort((a, b) => apparent(a.id, 99) - apparent(b.id, 99));
      case "rain":
        return [...list].sort((a, b) => rain(b.id) - rain(a.id));
      default:
        return list;
    }
  });

  protected readonly weatherOf = (id: string): CityWeather | null => this.service.byCity()[id] ?? null;
  protected readonly loadedCount = computed(() => Object.keys(this.service.byCity()).length);

  /** Reportes de la comunidad cerca de la ciudad elegida (última semana). */
  protected readonly nearby = computed(() => {
    const c = this.service.city();
    this.community.posts();
    return c ? this.community.nearbyCounts(c.latitude, c.longitude) : {};
  });
  protected readonly nearbyList = computed(() =>
    CATEGORIES.map((c) => ({ c, n: this.nearby()[c.id] ?? 0 })).filter((x) => x.n > 0),
  );
  /** Texto de respaldo sin IA: orientación por sensación térmica más avisos de la comunidad. */
  protected readonly fallbackAdvice = computed(() => {
    const w = this.service.current();
    if (!w) return "";
    const parts = [comfortOf(w.current.apparent).tip];
    if ((w.days[0]?.rainChance ?? 0) >= 60) parts.push("Hay alta probabilidad de lluvia: evita cruzar quebradas y zonas inundables.");
    const n = this.nearby();
    if (n.dengue) parts.push(`Vecinos reportaron ${n.dengue} ${n.dengue === 1 ? "caso" : "casos"} de dengue cerca esta semana: elimina el agua estancada.`);
    return parts.join(" ");
  });
  private readonly aiAdvice = signal<{ key: string; text: string } | null>(null);
  protected readonly advice = computed(() => {
    const key = this.adviceKey();
    const ai = this.aiAdvice();
    return ai && ai.key === key ? { text: ai.text, ai: true } : { text: this.fallbackAdvice(), ai: false };
  });
  private readonly adviceKey = computed(() => {
    const w = this.service.current();
    return w ? `${w.city.id}|${Math.round(w.current.apparent)}|${JSON.stringify(this.nearby())}` : "";
  });
  protected readonly categoryOf = categoryOf;

  constructor() {
    effect(() => {
      const w = this.service.current();
      const key = this.adviceKey();
      if (!w || this.community.mode() !== "servidor") return;
      void this.community
        .weatherAdvice({
          city: w.city.name,
          temperature: w.current.temperature,
          apparent: w.current.apparent,
          humidity: w.current.humidity,
          rainChance: w.days[0]?.rainChance ?? 0,
          condition: describe(w.current.code, w.current.isDay),
          reports: this.nearby(),
        })
        .then((text) => {
          if (text) this.aiAdvice.set({ key, text });
        });
    });
  }

  ngOnInit(): void {
    if (this.community.mode() === "cargando" && !this.community.loading()) void this.community.init();
    void this.service.load(this.service.cityId());
    void this.service.loadMany(CITIES.map((c) => c.id));
  }

  protected weekday(date: string): string {
    return new Date(`${date}T12:00:00`).toLocaleDateString("es-PE", { weekday: "short", day: "numeric" });
  }

  protected clear(): void {
    this.query.set("");
    this.region.set("");
    this.condition.set("");
    this.sort.set("name");
  }

  protected iconFor(code: number): string {
    return conditionOf(code) === "sunny" ? "sun" : "rain";
  }
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
