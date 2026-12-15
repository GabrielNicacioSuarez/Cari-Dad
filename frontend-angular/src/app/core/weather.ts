import { Injectable, computed, signal } from "@angular/core";

export type Region = "Costa" | "Sierra" | "Selva";
export interface City {
  id: string;
  name: string;
  department: string;
  region: Region;
  latitude: number;
  longitude: number;
}

/** Capitales departamentales. Las coordenadas son aproximadas y bastan para el pronóstico. */
export const CITIES: City[] = [
  { id: "trujillo", name: "Trujillo", department: "La Libertad", region: "Costa", latitude: -8.11, longitude: -79.03 },
  { id: "lima", name: "Lima", department: "Lima", region: "Costa", latitude: -12.05, longitude: -77.04 },
  { id: "piura", name: "Piura", department: "Piura", region: "Costa", latitude: -5.19, longitude: -80.63 },
  { id: "chiclayo", name: "Chiclayo", department: "Lambayeque", region: "Costa", latitude: -6.77, longitude: -79.84 },
  { id: "tumbes", name: "Tumbes", department: "Tumbes", region: "Costa", latitude: -3.57, longitude: -80.45 },
  { id: "ica", name: "Ica", department: "Ica", region: "Costa", latitude: -14.07, longitude: -75.73 },
  { id: "tacna", name: "Tacna", department: "Tacna", region: "Costa", latitude: -18.01, longitude: -70.25 },
  { id: "moquegua", name: "Moquegua", department: "Moquegua", region: "Costa", latitude: -17.19, longitude: -70.93 },
  { id: "arequipa", name: "Arequipa", department: "Arequipa", region: "Sierra", latitude: -16.41, longitude: -71.54 },
  { id: "cajamarca", name: "Cajamarca", department: "Cajamarca", region: "Sierra", latitude: -7.16, longitude: -78.51 },
  { id: "huaraz", name: "Huaraz", department: "Áncash", region: "Sierra", latitude: -9.53, longitude: -77.53 },
  { id: "huancayo", name: "Huancayo", department: "Junín", region: "Sierra", latitude: -12.07, longitude: -75.21 },
  { id: "ayacucho", name: "Ayacucho", department: "Ayacucho", region: "Sierra", latitude: -13.16, longitude: -74.22 },
  { id: "cusco", name: "Cusco", department: "Cusco", region: "Sierra", latitude: -13.53, longitude: -71.97 },
  { id: "puno", name: "Puno", department: "Puno", region: "Sierra", latitude: -15.84, longitude: -70.02 },
  { id: "huancavelica", name: "Huancavelica", department: "Huancavelica", region: "Sierra", latitude: -12.79, longitude: -74.98 },
  { id: "abancay", name: "Abancay", department: "Apurímac", region: "Sierra", latitude: -13.64, longitude: -72.88 },
  { id: "cerro-de-pasco", name: "Cerro de Pasco", department: "Pasco", region: "Sierra", latitude: -10.68, longitude: -76.26 },
  { id: "huanuco", name: "Huánuco", department: "Huánuco", region: "Sierra", latitude: -9.93, longitude: -76.24 },
  { id: "iquitos", name: "Iquitos", department: "Loreto", region: "Selva", latitude: -3.75, longitude: -73.25 },
  { id: "pucallpa", name: "Pucallpa", department: "Ucayali", region: "Selva", latitude: -8.38, longitude: -74.55 },
  { id: "moyobamba", name: "Moyobamba", department: "San Martín", region: "Selva", latitude: -6.03, longitude: -76.97 },
  { id: "chachapoyas", name: "Chachapoyas", department: "Amazonas", region: "Selva", latitude: -6.23, longitude: -77.87 },
  { id: "puerto-maldonado", name: "Puerto Maldonado", department: "Madre de Dios", region: "Selva", latitude: -12.59, longitude: -69.19 },
];

export const DEFAULT_CITY = "trujillo";

/** Ambiente visual que adopta la página según el tiempo. */
export type Mood = "sunny" | "clear-night" | "cloudy" | "fog" | "rain" | "storm";
export type Condition = "sunny" | "cloudy" | "rain" | "storm" | "fog";

export interface Current {
  temperature: number;
  apparent: number;
  humidity: number;
  precipitation: number;
  windKmh: number;
  code: number;
  isDay: boolean;
}
export interface DayForecast {
  date: string;
  max: number;
  min: number;
  rainChance: number;
  code: number;
}
export interface CityWeather {
  city: City;
  current: Current;
  days: DayForecast[];
  updatedAt: string;
}

export function conditionOf(code: number): Condition {
  if (code >= 95) return "storm";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 71 && code <= 77) || code === 85 || code === 86) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code === 0 || code === 1) return "sunny";
  return "cloudy";
}

export function describe(code: number, isDay = true): string {
  if (code === 0) return isDay ? "Despejado" : "Noche despejada";
  if (code === 1) return isDay ? "Mayormente soleado" : "Mayormente despejado";
  if (code === 2) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if (code === 45 || code === 48) return "Neblina";
  if (code >= 51 && code <= 57) return "Llovizna";
  if (code >= 61 && code <= 67) return "Lluvia";
  if (code >= 71 && code <= 77) return "Nieve";
  if (code >= 80 && code <= 82) return "Chubascos";
  if (code === 85 || code === 86) return "Chubascos de nieve";
  if (code >= 95) return "Tormenta eléctrica";
  return "Variable";
}

export function moodOf(code: number, isDay: boolean): Mood {
  const c = conditionOf(code);
  if (c === "storm") return "storm";
  if (c === "rain") return "rain";
  if (c === "fog") return "fog";
  if (!isDay && c === "sunny") return "clear-night";
  if (c === "sunny") return "sunny";
  return "cloudy";
}

export type Comfort = "cold" | "cool" | "mild" | "warm" | "hot" | "extreme";
export interface ComfortInfo {
  level: Comfort;
  label: string;
  tip: string;
}

/** Orientación práctica según la sensación térmica; no sustituye indicaciones de salud. */
export function comfortOf(apparent: number): ComfortInfo {
  if (apparent < 8) return { level: "cold", label: "Frío intenso", tip: "Abrígate bien y protege a niños y adultos mayores." };
  if (apparent < 16) return { level: "cool", label: "Fresco", tip: "Lleva una casaca ligera." };
  if (apparent < 25) return { level: "mild", label: "Agradable", tip: "Condiciones cómodas para salir." };
  if (apparent < 31) return { level: "warm", label: "Cálido", tip: "Toma agua con frecuencia y usa protector solar." };
  if (apparent < 36) return { level: "hot", label: "Calor", tip: "Evita el sol del mediodía, hidrátate y busca sombra." };
  return { level: "extreme", label: "Calor extremo", tip: "Limita la actividad al aire libre y vigila a niños y adultos mayores." };
}

export function weatherUrl(city: City): string {
  const q = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "America/Lima",
    forecast_days: "5",
  });
  return `https://api.open-meteo.com/v1/forecast?${q.toString()}`;
}

/** Convierte la respuesta de Open-Meteo; devuelve null si faltan datos esenciales. */
export function parseWeather(city: City, raw: unknown, now = new Date()): CityWeather | null {
  const data = raw as {
    current?: Record<string, number>;
    daily?: Record<string, (number | null)[] & string[]>;
  };
  const c = data?.current;
  if (!c || typeof c["temperature_2m"] !== "number" || typeof c["apparent_temperature"] !== "number") return null;
  const d = data.daily;
  const days: DayForecast[] = (d?.["time"] ?? []).map((date: string, i: number) => ({
    date,
    max: Number(d?.["temperature_2m_max"]?.[i] ?? 0),
    min: Number(d?.["temperature_2m_min"]?.[i] ?? 0),
    rainChance: Number(d?.["precipitation_probability_max"]?.[i] ?? 0),
    code: Number(d?.["weather_code"]?.[i] ?? 0),
  }));
  return {
    city,
    current: {
      temperature: c["temperature_2m"],
      apparent: c["apparent_temperature"],
      humidity: c["relative_humidity_2m"] ?? 0,
      precipitation: c["precipitation"] ?? 0,
      windKmh: c["wind_speed_10m"] ?? 0,
      code: c["weather_code"] ?? 0,
      isDay: c["is_day"] === 1,
    },
    days,
    updatedAt: now.toISOString(),
  };
}

const CACHE_KEY = "caridad.weather.v1";
const CITY_KEY = "caridad.weather.city";
const FRESH_MS = 15 * 60 * 1000;

@Injectable({ providedIn: "root" })
export class WeatherService {
  readonly cities = CITIES;
  readonly cityId = signal(readStored(CITY_KEY) ?? DEFAULT_CITY);
  readonly byCity = signal<Record<string, CityWeather>>(readCache());
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly city = computed(() => CITIES.find((c) => c.id === this.cityId()) ?? CITIES[0]);
  readonly current = computed(() => this.byCity()[this.city().id] ?? null);
  readonly mood = computed<Mood | null>(() => {
    const w = this.current();
    return w ? moodOf(w.current.code, w.current.isDay) : null;
  });

  select(id: string): void {
    if (!CITIES.some((c) => c.id === id)) return;
    this.cityId.set(id);
    writeStored(CITY_KEY, id);
    void this.load(id);
  }

  /** Carga una ciudad. Reutiliza datos de menos de 15 minutos salvo que se fuerce. */
  async load(id = this.cityId(), force = false): Promise<void> {
    const city = CITIES.find((c) => c.id === id);
    if (!city) return;
    const cached = this.byCity()[id];
    if (!force && cached && Date.now() - Date.parse(cached.updatedAt) < FRESH_MS) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const response = await fetch(weatherUrl(city), { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(String(response.status));
      const parsed = parseWeather(city, await response.json());
      if (!parsed) throw new Error("respuesta incompleta");
      this.byCity.update((all) => ({ ...all, [id]: parsed }));
      writeStored(CACHE_KEY, JSON.stringify(this.byCity()));
    } catch {
      this.error.set(
        cached
          ? "No se pudo actualizar. Se muestran los últimos datos guardados."
          : "No se pudo consultar el clima. Revisa tu conexión e inténtalo de nuevo.",
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Carga varias ciudades en lotes pequeños para no saturar el servicio. */
  async loadMany(ids: string[]): Promise<void> {
    for (let i = 0; i < ids.length; i += 4) {
      await Promise.all(ids.slice(i, i + 4).map((id) => this.load(id)));
    }
  }
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sin almacenamiento disponible */
  }
}
function readCache(): Record<string, CityWeather> {
  try {
    const parsed = JSON.parse(readStored(CACHE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
