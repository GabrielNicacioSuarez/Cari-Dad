import { DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Icon } from "../../shared/ui";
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
  imports: [FormsModule, DecimalPipe, Icon],
  templateUrl: "./weather.html",
})
export class Weather implements OnInit {
  protected readonly service = inject(WeatherService);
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

  ngOnInit(): void {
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
