import {
  Component,
  ElementRef,
  ViewChild,
  effect,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { SolareService } from "../core/solare.service";

interface QuickOption {
  label: string;
  prompt: string;
}

@Component({
  selector: "app-solare-widget",
  host: { "(window:resize)": "onResize()" },
  imports: [FormsModule],
  template: `
    @if (solare.navigationNotice(); as notice) {
      <div class="solare-toast" role="status" aria-live="polite">
        <span aria-hidden="true">🧭</span>
        <span>{{ notice }}</span>
      </div>
    }

    @if (!solare.isOpen()) {
      <button
        type="button"
        class="cd-chat-link solare-launcher"
        #launcher
        (click)="openDrawer()"
        aria-label="Solare ¿Te ayudo? Abrir asistente"
      >
        <span class="solare-sun" aria-hidden="true">☀</span>
        <span class="solare-launcher-copy">
          <strong>Solare</strong>
          <small>¿Te ayudo?</small>
        </span>
      </button>
    } @else {
      <section
        #drawer
        tabindex="-1"
        class="solare-drawer"
        [class.solare-large]="solare.largeText()"
        role="dialog"
        aria-modal="false"
        aria-label="Asistente virtual Solare"
        (keydown.escape)="closeDrawer()"
      >
        <div class="solare-header">
          <div class="solare-brand">
            <span class="solare-avatar" aria-hidden="true">☀</span>
            <div>
              <h2>Solare</h2>
              <p>Guía fácil · Cari-Dad</p>
            </div>
          </div>

          <div class="solare-tools">
            <button
              type="button"
              class="solare-tool-btn"
              [class.is-active]="solare.largeText()"
              (click)="solare.toggleLargeText()"
              [attr.aria-pressed]="solare.largeText()"
              title="Agrandar o reducir tamaño de letra"
            >
              A+
            </button>
            <button
              type="button"
              class="solare-tool-btn"
              [class.is-active]="solare.autoVoice()"
              (click)="solare.toggleAutoVoice()"
              [attr.aria-pressed]="solare.autoVoice()"
              title="Leer respuestas en voz alta automáticamente"
            >
              {{ solare.autoVoice() ? "🔊 Voz" : "🔈 Voz" }}
            </button>
            <button
              type="button"
              class="solare-tool-btn"
              (click)="solare.clearConversation()"
              title="Nueva conversación"
              aria-label="Nueva conversación"
            >
              ↺
            </button>
            <button
              type="button"
              class="solare-close-btn"
              (click)="closeDrawer()"
              aria-label="Cerrar Solare"
            >
              ✕
            </button>
          </div>
        </div>

        <div class="solare-quick-bar" aria-label="Opciones rápidas">
          @for (q of solare.cat.list("faq"); track q.id) {
            <button
              type="button"
              class="solare-chip"
              (click)="sendQuick(q.question)"
              [disabled]="solare.loading()"
            >
              {{ q.question }}
            </button>
          }
          @if (solare.cat.one("chat")?.mode !== "Solo preguntas frecuentes") {
            @for (opt of quickOptions; track opt.label) {
              <button
                type="button"
                class="solare-chip"
                (click)="sendQuick(opt.prompt)"
                [disabled]="solare.loading()"
              >
                {{ opt.label }}
              </button>
            }
          }
        </div>

        <div
          class="solare-messages"
          #scrollBox
          (scroll)="trackPosition(scrollBox)"
          aria-live="polite"
        >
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
                        (click)="solare.navigateTo(act.path, true)"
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
                          : "🔊 Escuchar"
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

        <form class="solare-form" (ngSubmit)="submit()">
          <label class="sr-only" for="solare-input"
            >Escribe tu consulta para Solare</label
          >
          <input
            id="solare-input"
            type="text"
            name="solareInput"
            [(ngModel)]="draft"
            [disabled]="solare.loading()"
            placeholder="Tu consulta…"
            autocomplete="off"
          />
          <button
            type="button"
            class="solare-mic-btn"
            [class.is-listening]="solare.listening()"
            (click)="dictate()"
            [disabled]="solare.loading()"
            title="Hablar por micrófono"
            aria-label="Hablar por micrófono"
          >
            {{ solare.listening() ? "●" : "🎤" }}
          </button>
          <button
            type="submit"
            class="solare-send-btn"
            [disabled]="solare.loading() || !draft().trim()"
          >
            Enviar
          </button>
        </form>

        <p class="solare-disclaimer">
          En peligro inmediato llama al <strong>105</strong> (PNP),
          <strong>116</strong> (Bomberos) o <strong>106</strong> (SAMU).
        </p>
      </section>
    }
  `,
})
export class SolareWidget {
  solare = inject(SolareService);
  draft = signal("");

  @ViewChild("scrollBox") scrollBox?: ElementRef<HTMLDivElement>;
  @ViewChild("drawer") drawer?: ElementRef<HTMLElement>;
  @ViewChild("launcher") launcher?: ElementRef<HTMLElement>;

  /** Al abrir, el foco pasa al chat para quien usa teclado o lector de pantalla. */
  openDrawer(): void {
    this.solare.open();
    setTimeout(() => this.drawer?.nativeElement.focus(), 0);
  }

  /** Al cerrar con Esc o con el botón, el foco vuelve al botón que lo abrió. */
  closeDrawer(): void {
    this.solare.close();
    setTimeout(() => this.launcher?.nativeElement.focus(), 0);
  }

  readonly quickOptions: QuickOption[] = [
    { label: "🚨 Emergencia", prompt: "Tengo una emergencia, ¿a quién llamo?" },
    { label: "Alertas", prompt: "Quiero ver alertas por distrito" },
    { label: "Evacuación", prompt: "Quiero consultar el mapa de evacuación" },
    {
      label: "💜 Donar / Yape",
      prompt: "¿Cómo puedo donar por Yape de forma segura?",
    },
    {
      label: "🗺️ Reportes en mapa",
      prompt: "Quiero ver o avisar un problema en el mapa de Comunidad",
    },
    {
      label: "🎒 Mochila",
      prompt: "¿Qué debe llevar la mochila de emergencia?",
    },
    {
      label: "🌧️ Lluvias y dengue",
      prompt: "¿Cómo prevenir el dengue y actuar ante lluvias?",
    },
    {
      label: "🧭 Ayuda para navegar",
      prompt: "Soy nuevo y no sé usar esta página, guíame",
    },
  ];

  constructor() {
    effect(() => {
      this.solare.messages();
      this.solare.loading();
      this.solare.isOpen();
      setTimeout(() => {
        const el = this.scrollBox?.nativeElement;
        if (el) {
          this.followLatest = true;
          el.scrollTop = el.scrollHeight;
        }
      }, 40);
    });
  }

  onResize(): void {
    const box = this.scrollBox?.nativeElement;
    if (box && this.followLatest) box.scrollTop = box.scrollHeight;
  }
  followLatest = true;
  trackPosition(box: HTMLElement): void {
    this.followLatest =
      box.scrollHeight - box.scrollTop - box.clientHeight < 24;
  }

  submit(): void {
    const text = this.draft().trim();
    if (!text) return;
    this.draft.set("");
    void this.solare.sendMessage(text);
  }

  sendQuick(prompt: string): void {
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
