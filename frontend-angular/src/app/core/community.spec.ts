import { describe, expect, it } from "vitest";
import { CATEGORIES, Post, applyFilters, classifyByRules, detectAlerts, findSimilar, matchesQuery, localSummary, reviewText } from "./community";

const post = (over: Partial<Post>): Post => ({
  id: "1", category: "agua", title: "t", body: "b", alias: "a", place: "Lima",
  lat: -12, lng: -77, status: "Publicado", created: Date.parse("2026-12-10T12:00:00-05:00"),
  replies: [], ...over,
});
const all = () => new Set(CATEGORIES.map((c) => c.id));

describe("comunidad", () => {
  it("clasifica por palabras clave, con tildes", () => {
    expect(classifyByRules("Se cayó un poste y no hay luz")).toBe("electricidad");
    expect(classifyByRules("Casos de dengue y zancudos")).toBe("dengue");
    expect(classifyByRules("Desagüe colapsado")).toBe("agua");
    expect(classifyByRules("Quiero organizar una olla común")).toBe("otros");
  });
  it("filtra por categoría, fecha y texto", () => {
    const list = [
      post({ id: "a", category: "agua", title: "Buzón abierto" }),
      post({ id: "b", category: "dengue", created: Date.parse("2026-11-01T12:00:00-05:00") }),
    ];
    const f = { categories: all(), from: "", to: "", q: "" };
    expect(applyFilters(list, f).map((p) => p.id)).toEqual(["a", "b"]);
    expect(applyFilters(list, { ...f, categories: new Set(["dengue" as const]) }).map((p) => p.id)).toEqual(["b"]);
    expect(applyFilters(list, { ...f, from: "2026-12-01" }).map((p) => p.id)).toEqual(["a"]);
    expect(applyFilters(list, { ...f, to: "2026-11-30" }).map((p) => p.id)).toEqual(["b"]);
    expect(applyFilters(list, { ...f, q: "buzon" }).map((p) => p.id)).toEqual(["a"]);
  });
  it("incluye el último día completo del rango", () => {
    const l = [post({ created: Date.parse("2026-12-10T23:30:00-05:00") })];
    expect(applyFilters(l, { categories: all(), from: "", to: "2026-12-10", q: "" })).toHaveLength(1);
  });
  it("detecta datos personales y lenguaje ofensivo", () => {
    expect(reviewText("Llámame al 987 654 321")).toEqual({ flags: ["telefono"], held: true });
    expect(reviewText("Escribe a vecino@correo.com").flags).toContain("correo");
    expect(reviewText("Vivo en Jr. Los Pinos 1234").flags).toContain("direccion");
    expect(reviewText("Son unos idiotas").held).toBe(true);
    expect(reviewText("Más info en https://ejemplo.pe")).toEqual({ flags: ["enlace"], held: false });
    expect(reviewText("Se fue la luz en el barrio")).toEqual({ flags: [], held: false });
  });
  it("resume por conteo sin IA", () => {
    const l = [post({ id: "a", category: "agua", title: "Buzón roto", place: "Trujillo" }), post({ id: "b", category: "agua" })];
    expect(localSummary(l)).toContain("2 reportes: 2 de agua y desagüe");
    expect(localSummary([])).toContain("No hay reportes");
  });
  it("avisa cuando una categoría sube en una zona", () => {
    const now = Date.parse("2026-12-15T12:00:00-05:00");
    const h = (n: number) => now - n * 3_600_000;
    const dengue = (id: string, created: number) => post({ id, category: "dengue", place: "Piura", lat: -5.19, lng: -80.63, created });
    const spike = [dengue("a", h(2)), dengue("b", h(10)), dengue("c", h(30))];
    expect(detectAlerts(spike, now)).toEqual([{ category: "dengue", place: "Piura", recent: 3, baseline: 0 }]);
    // Con una semana ya movida, 3 reportes no son un aumento.
    const busy = [...spike, ...Array.from({ length: 14 }, (_, i) => dengue("o" + i, h(60 + i * 10)))];
    expect(detectAlerts(busy, now)).toEqual([]);
    // Ocultos y ejemplos no cuentan.
    expect(detectAlerts(spike.map((p) => ({ ...p, status: "Oculto" })), now)).toEqual([]);
  });
  it("la búsqueda entiende palabras equivalentes", () => {
    expect(matchesQuery("Poste caído, apagón desde ayer", "no tengo luz")).toBe(true);
    expect(matchesQuery("Buzón colapsado", "sin luz")).toBe(false);
    expect(matchesQuery("Cualquier cosa", "")).toBe(true);
    expect(matchesQuery("Casos de dengue en Piura", "dengue piura")).toBe(true);
  });
  it("encuentra reportes parecidos cerca y recientes", () => {
    const now = Date.parse("2026-12-15T12:00:00-05:00");
    const near = post({ id: "n", category: "agua", title: "Buzón colapsado en la avenida", body: "Desagüe rebalsando", lat: -8.11, lng: -79.03, created: now - 3_600_000 });
    const far = post({ id: "f", category: "agua", title: "Buzón colapsado", body: "Desagüe rebalsando", lat: -12, lng: -77, created: now - 3_600_000 });
    const old = post({ id: "o", category: "agua", title: "Buzón colapsado", body: "Desagüe rebalsando", lat: -8.11, lng: -79.03, created: now - 20 * 86_400_000 });
    const hidden = { ...near, id: "h", status: "Oculto" };
    const draft = { title: "Buzón colapsado", body: "El desagüe rebalsa en la calle", lat: -8.1, lng: -79.02 };
    expect(findSimilar(draft, [near, far, old, hidden], now).map((p) => p.id)).toEqual(["n"]);
    expect(findSimilar({ ...draft, title: "Fiesta", body: "Habrá música" }, [near], now)).toEqual([]);
  });
});
