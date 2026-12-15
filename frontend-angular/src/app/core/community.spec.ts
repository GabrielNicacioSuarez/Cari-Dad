import { describe, expect, it } from "vitest";
import { CATEGORIES, Post, applyFilters, classifyByRules, localSummary, reviewText } from "./community";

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
});
