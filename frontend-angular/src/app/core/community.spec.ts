import { describe, expect, it } from "vitest";
import { CATEGORIES, Post, applyFilters, classifyByRules } from "./community";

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
});
