import { Component, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
export const topics = [
  {
    id: "ayuda",
    title: "Quiero donar",
    text: "Puedes consultar la campaña de Cáritas en Cómo ayudar. Los aportes se realizan directamente en los canales oficiales de la organización.",
    path: "/donaciones",
    action: "Ver cómo colaborar",
  },
  {
    id: "preparacion",
    title: "Quiero prepararme",
    text: "El módulo de prevención reúne un plan familiar, una mochila, información de salud, avisos y mapas con sus fuentes y límites de cobertura.",
    path: "/prevencion",
    action: "Abrir prevención",
  },
  {
    id: "emergencia",
    title: "Necesito un contacto",
    text: "Encuentra las líneas oficiales de Policía, Bomberos y SAMU. Cari-Dad no envía servicios de emergencia.",
    path: "/contactos",
    action: "Ver contactos",
  },
  {
    id: "reportar",
    title: "Quiero reportar",
    text: "Describe la incidencia y márcala en el mapa. El formulario indica si estás en modo de prueba. Para pedir auxilio usa los contactos de emergencia.",
    path: "/reportes",
    action: "Abrir reportes",
  },
];
@Component({
  imports: [RouterLink],
  template: `<header class="cd-page-heading">
      <p class="eyebrow">Orientación ciudadana</p>
      <h1>¿Cómo podemos orientarte?</h1>
      <p class="lead">
        Elige lo que necesitas y te mostraremos dónde encontrarlo.
      </p>
    </header>
    <div class="cd-assistant panel">
      <div class="cd-assistant-heading">
        <span class="cd-heart" aria-hidden="true">✦</span>
        <div>
          <h2>Orientador Cari-Dad</h2>
          <p>Opciones guiadas · No utiliza IA en esta versión</p>
        </div>
      </div>
      <div class="cd-chat-bubble">
        Hola. Puedo ayudarte a encontrar las secciones de Cari-Dad. ¿Qué
        necesitas consultar?
      </div>
      <div class="cd-topic-buttons">
        @for (t of topics; track t.id) {
          <button
            class="btn-secondary"
            (click)="selected.set(t)"
            [attr.aria-pressed]="selected()?.id === t.id"
          >
            {{ t.title }}
          </button>
        }
      </div>
      @if (selected(); as t) {
        <div class="cd-chat-answer" aria-live="polite">
          <strong>{{ t.title }}</strong>
          <p>{{ t.text }}</p>
          <a class="btn-primary" [routerLink]="t.path">{{ t.action }}</a>
        </div>
      }
      <p class="cd-fine">
        La conversación libre con IA se integrará en el módulo del equipo
        responsable. Este orientador no evalúa riesgos ni ofrece diagnósticos.
      </p>
    </div>`,
})
export class Assistant {
  topics = topics;
  selected = signal<(typeof topics)[number] | null>(null);
}
