import { Component, ElementRef, ViewChild, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { SolareService } from "../../core/solare.service";

export const topics = [
  {
    id: "emergencia",
    title: "🚨 Tengo una emergencia",
    text: "Consulta los números gratuitos 105 (Policía), 116 (Bomberos), 106 (SAMU) y 115 (Defensa Civil), además de hospitales cercanos.",
    path: "/contactos",
    action: "Ir a Contactos de emergencia",
    prompt: "Tengo una emergencia, ¿a qué número o institución debo acudir?",
  },
  {
    id: "ayuda",
    title: "💜 Quiero donar (Yape y acopio)",
    text: "Revisa los canales oficiales de Cáritas del Perú (Yape/Plin 996 379 390), Banco de Alimentos, Cruz Roja y puntos de acopio.",
    path: "/donaciones",
    action: "Ir a Donaciones y Yape",
    prompt: "¿Cómo puedo donar de forma segura y por Yape?",
  },
  {
    id: "comunidad",
    title: "🗺️ Comunidad: reportes en el mapa",
    text: "Mira lo que avisan tus vecinos (cortes de luz, agua, huaicos, vías bloqueadas o dengue) y marca un punto en el mapa para avisar.",
    path: "/comunidad",
    action: "Ir a Comunidad en el mapa",
    prompt: "¿Cómo funciona Comunidad y cómo aviso un problema en el mapa?",
  },
  {
    id: "mochila",
    title: "🎒 Mochila de emergencia",
    text: "Revisa la lista paso a paso con agua, alimentos, botiquín, linterna, radio y documentos para tu familia.",
    path: "/prevencion/mochila",
    action: "Abrir Mochila de emergencia",
    prompt: "Explícame cómo preparar la mochila de emergencia",
  },
  {
    id: "preparacion",
    title: "🌧️ Prevención, lluvias y dengue",
    text: "Aprende cómo actuar antes, durante y después de lluvias intensas, ver avisos de SENAMHI y prevenir el dengue.",
    path: "/prevencion",
    action: "Abrir Prevención",
    prompt: "¿Cómo actuar ante lluvias intensas, inundaciones y dengue?",
  },
  {
    id: "navegacion",
    title: "🧭 No sé usar la página",
    text: "Pídele a Solare que te guíe o te lleve directamente a cualquier sección con un solo toque.",
    path: "/",
    action: "Volver al Inicio",
    prompt: "Soy nuevo y no sé cómo usar esta página, ayúdame paso a paso",
  },
];

@Component({
  imports: [RouterLink, FormsModule],
  template: `@if(!solare.cat.enabled()){<p class="cd-info">Solare está en pausa. Consulta el directorio de <a routerLink="/contactos">contactos</a>.</p>}@else{<header class="cd-page-heading">
      <p class="eyebrow">Asistente ciudadano · Guía fácil</p>
      <h1>Conversa con <span>Solare</span></h1>
      <p class="lead">
        Pregúntame con tus propias palabras, usa el micrófono para hablar o
        toca una tarjeta. Te explico sin términos difíciles y te llevo directo a
        la sección que necesites.
      </p>
    </header><div class="actions">@for(q of solare.cat.list("faq");track q.id){<button class="btn-secondary" (click)="solare.sendMessage(q.question)">{{q.question}}</button>}</div>

    <div
      class="cd-assistant panel solare-full"
      [class.solare-large]="solare.largeText()"
    >
      <div class="cd-assistant-heading solare-full-head">
        <span class="solare-avatar solare-avatar-lg" aria-hidden="true">☀</span>
        <div class="solare-full-title">
          <h2>Solare</h2>
          <p>
            Asistente de Cari-Dad · Orientación en emergencias, donaciones,
            comunidad en el mapa y navegación
          </p>
        </div>
        <div class="solare-tools">
          <button
            type="button"
            class="solare-tool-btn"
            [class.is-active]="solare.largeText()"
            (click)="solare.toggleLargeText()"
            [attr.aria-pressed]="solare.largeText()"
          >
            {{ solare.largeText() ? "Letra normal" : "A+ Letra grande" }}
          </button>
          <button
            type="button"
            class="solare-tool-btn"
            [class.is-active]="solare.autoVoice()"
            (click)="solare.toggleAutoVoice()"
            [attr.aria-pressed]="solare.autoVoice()"
          >
            {{ solare.autoVoice() ? "🔊 Voz activa" : "🔈 Leer en voz" }}
          </button>
        </div>
      </div>

      <div class="solare-messages solare-messages-full" #scrollBox aria-live="polite">
        @for (msg of solare.messages(); track msg.id) {
          <article
            class="solare-msg"
            [class.solare-msg-user]="msg.sender === 'user'"
            [class.solare-msg-bot]="msg.sender === 'bot'"
          >
            <div class="solare-bubble">
              <p class="solare-text">{{ msg.text }}</p>
              @if (msg.actions?.length) {
                <div class="solare-actions">
                  @for (act of msg.actions; track act.path) {
                    <button
                      type="button"
                      class="solare-nav-btn"
                      (click)="solare.navigateTo(act.path)"
                    >
                      <span>{{ act.label }}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  }
                </div>
              }
              @if (msg.sender === "bot") {
                <div class="solare-msg-meta">
                  <button
                    type="button"
                    class="solare-speak-btn"
                    (click)="solare.speakMessage(msg)"
                  >
                    {{
                      solare.speakingId() === msg.id
                        ? "⏹ Detener audio"
                        : "🔊 Escuchar respuesta"
                    }}
                  </button>
                </div>
              }
            </div>
          </article>
        }
        @if (solare.loading()) {
          <article class="solare-msg solare-msg-bot">
            <div class="solare-bubble solare-typing">
              <span>Solare está pensando…</span>
            </div>
          </article>
        }
      </div>

      <form class="solare-form solare-form-full" (ngSubmit)="submit()">
        <label class="sr-only" for="solare-page-input"
          >Escribe tu consulta para Solare</label
        >
        <input
          id="solare-page-input"
          type="text"
          name="solarePageInput"
          [(ngModel)]="draft"
          [disabled]="solare.loading()"
          placeholder="Ejemplo: ¿A quién llamo si se inunda mi calle? o Llévame a comunidad"
          autocomplete="off"
        />
        <button
          type="button"
          class="solare-mic-btn"
          [class.is-listening]="solare.listening()"
          (click)="dictate()"
          [disabled]="solare.loading()"
          aria-label="Hablar por micrófono"
        >
          {{ solare.listening() ? "● Escuchando" : "🎤 Hablar" }}
        </button>
        <button
          type="submit"
          class="btn-primary"
          [disabled]="solare.loading() || !draft().trim()"
        >
          Enviar consulta
        </button>
      </form>

      <div class="solare-cards-section">
        <h3>O toca una tarjeta de ayuda rápida</h3>
        <div class="solare-cards-grid">
          @for (t of topics; track t.id) {
            <article class="solare-topic-card">
              <strong>{{ t.title }}</strong>
              <p>{{ t.text }}</p>
              <div class="actions">
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="askTopic(t.prompt)"
                  [disabled]="solare.loading()"
                >
                  Preguntar a Solare
                </button>
                <a class="btn-primary" [routerLink]="t.path">{{ t.action }}</a>
              </div>
            </article>
          }
        </div>
      </div>

      <p class="cd-fine">
        Solare orienta sobre el uso de Cari-Dad y canales oficiales. En caso de
        emergencia inmediata llama al 105 (PNP), 116 (Bomberos) o 106 (SAMU).
      </p>
    </div>}`,
})
export class Assistant {
  solare = inject(SolareService);
  topics = topics;
  draft = signal("");

  @ViewChild("scrollBox") scrollBox?: ElementRef<HTMLDivElement>;

  constructor() {
    effect(() => {
      this.solare.messages();
      this.solare.loading();
      setTimeout(() => {
        const el = this.scrollBox?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      }, 40);
    });
  }

  submit(): void {
    const text = this.draft().trim();
    if (!text) return;
    this.draft.set("");
    void this.solare.sendMessage(text);
  }

  askTopic(prompt: string): void {
    void this.solare.sendMessage(prompt);
  }

  dictate(): void {
    this.solare.startDictation((spoken) => {
      this.draft.set(spoken);
      void this.solare.sendMessage(spoken);
      this.draft.set("");
    });
  }
}
