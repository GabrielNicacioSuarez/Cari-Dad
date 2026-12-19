import { Bulletins } from "./bulletins";
import { inject, effect } from "@angular/core";
import { Catalog } from "../core/catalog";
import { Component, computed, input, signal } from "@angular/core";
import { DatePipe } from "@angular/common";
import type { Entry } from "../features/admin/admin";

@Component({
  selector: "cd-publications",
  imports: [DatePipe, Bulletins],
  template: ` <cd-bulletins [path]="path()" />
    @if (entries().length) {
      <section class="cd-section" aria-label="Publicaciones del equipo">
        <p class="eyebrow">Información del equipo · Cari-Dad</p>
        <div class="cd-two">
          @for (x of entries(); track $index) {
            <article class="cd-path">
              <small
                >{{ x.region }} · {{ x.updated | date: "dd/MM/yyyy" }}</small
              >
              <h3>{{ x.title }}</h3>
              <p style="white-space:pre-line;overflow-wrap:anywhere">
                {{ x.detail }}
              </p>
              <a
                class="cd-text-link"
                [href]="x.source"
                target="_blank"
                rel="noopener noreferrer"
                >Consultar fuente ↗</a
              >
            </article>
          }
        </div>
      </section>
    }`,
})
export class Publications {
  path = input.required<string>();
  data = signal<Entry[]>([]);
  entries = computed(() => {
    const path = this.path().split(/[?#]/)[0];
    const map: Record<string, string> = {
      "/comunidad": "Comunidad",
      "/clima": "Clima",
      "/actualidad": "Noticias",
      "/prevencion/avisos": "Alertas",
      "/contactos": "Contactos",
      "/donaciones": "Donaciones",
      "/asistente": "Chatbot",
    };
    const section =
      map[path] || (path.startsWith("/prevencion/") ? "Prevención" : "");
    return this.data().filter((x) => x.section === section);
  });
  cat = inject(Catalog);
  constructor() {
    effect(() => {
      this.cat.tick();
      this.reload();
    });
  }
  reload() {
    fetch("/api/publicaciones", { cache: "no-store" })
      .then((r) => r.json())
      .then((x) => {
        if (Array.isArray(x)) this.data.set(x);
      })
      .catch(() => {});
  }
}
