import { Component, inject, input, computed } from "@angular/core";
import { Catalog } from "../core/catalog";

@Component({
  selector: "cd-bulletins",
  template: `@if (entries().length) {
    <section class="cd-bulletins">
      <strong>{{ heading() }}</strong>
      @for (x of entries(); track x.id) {
        <article [attr.data-level]="x.level">
          @if (x.level) {
            <b>{{ x.level }} · {{ x.region }} · Hasta {{ x.expires }}</b>
          }
          @if (x.quantity) {
            <label
              ><input type="checkbox" /> {{ x.name }} · {{ x.quantity }}</label
            >
          } @else {
            <h3>{{ x.title }}</h3>
          }
          <p>{{ x.detail }}</p>
          @if (x.url) {
            <a [href]="x.url" target="_blank" rel="noopener noreferrer"
              >Consultar fuente ↗</a
            >
          }
        </article>
      }
    </section>
  }`,
})
export class Bulletins {
  cat = inject(Catalog);
  path = input.required<string>();
  route = computed(() => this.path().split(/[?#]/)[0]);
  heading = computed(() =>
    this.route() === "/comunidad"
      ? "Fijado por el equipo"
      : this.route().endsWith("/avisos")
        ? "Avisos del equipo · Cari-Dad"
        : this.route().endsWith("/mochila")
          ? "Complementos para tu mochila"
          : "Guías del equipo",
  );
  entries = computed(() => {
    const path = this.route();
    if (path === "/comunidad") return this.cat.list("board");
    if (path === "/prevencion/mochila") return this.cat.list("bag");
    if (path === "/prevencion/avisos") {
      this.cat.tick();
      const today = new Date(Date.now() - 18000000).toISOString().slice(0, 10);
      const levels = ["Urgente", "Atención", "Informativa"];
      return this.cat
        .list("alert")
        .filter((x) => x.expires >= today)
        .sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
    }
    const topics: Record<string, string> = {
      "/prevencion/preparacion": "Preparación",
      "/prevencion/salud": "Salud",
      "/prevencion/evacuacion": "Evacuación",
      "/prevencion/mapas": "Mapas",
    };
    return topics[path]
      ? this.cat.list("guide").filter((x) => x.topic === topics[path])
      : [];
  });
}
