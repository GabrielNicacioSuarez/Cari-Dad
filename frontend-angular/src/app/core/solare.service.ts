import { Catalog } from "./catalog";
import { effect } from "@angular/core";
import { Injectable, inject, signal } from "@angular/core";
import { Router } from "@angular/router";

export interface SolareNavAction {
  path: string;
  label: string;
}

export interface SolareMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  actions?: SolareNavAction[];
  timestamp: Date;
  isFallback?: boolean;
}

const N8N_CHAT_WEBHOOK_URL =
  "https://jaxsuah026.app.n8n.cloud/webhook/70dcd0d0-1d37-48d8-951e-678224468b79/chat";

const SESSION_KEY = "caridad.solare.sessionId";
const LARGE_TEXT_KEY = "caridad.solare.largeText";

const KNOWN_ROUTES: Record<string, string> = {
  "/": "Ir al Inicio",
  "/prevencion": "Ver prevención",
  "/alertas": "Ver Alertas por Distrito",
  "/contactos": "Ir a Contactos de Emergencia",
  "/donaciones": "Ir a Donaciones y Yape",
  "/comunidad": "Ir a Comunidad (Reportes en el mapa)",
  "/prevencion/preparacion": "Ver Plan Familiar",
  "/prevencion/avisos": "Ver Avisos Oficiales",
  "/prevencion/mapas": "Ver Mapas de Inundación",
  "/prevencion/evacuacion": "Ver Evacuación y Puntos de Ayuda",
  "/prevencion/mochila": "Ver Mochila de Emergencia",
  "/prevencion/salud": "Ver Salud y Dengue",
  "/clima": "Ver Clima y Sensación Térmica",
  "/actualidad": "Ver Ayuda en Regiones",
  "/asistente": "Abrir Asistente Solare",
  "/transparencia": "Ver Fuentes y Transparencia",
};

@Injectable({ providedIn: "root" })
export class SolareService {
  cat = inject(Catalog);
  private router = inject(Router);

  readonly isOpen = signal(false);
  readonly loading = signal(false);
  readonly largeText = signal(this.readLargeText());
  readonly speakingId = signal<string | null>(null);
  readonly listening = signal(false);
  readonly autoVoice = signal(false);
  readonly navigationNotice = signal<string | null>(null);

  readonly messages = signal<SolareMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "¡Hola! Soy Solare, tu asistente en Cari-Dad. Estoy aquí para ayudarte paso a paso, aunque sea tu primera vez usando esta página.\n\nPuedes escribirme, tocar el micrófono para hablarme o elegir una de las opciones de abajo.",
      actions: [
        { path: "/contactos", label: "Ver teléfonos de emergencia" },
        { path: "/comunidad", label: "Ver avisos de Comunidad" },
        { path: "/alertas", label: "Alertas por distrito" },
      ],
      timestamp: new Date(),
    },
  ]);

  private sessionId = this.getOrCreateSessionId();

  toggleOpen(): void {
    this.isOpen.update((v) => !v);
  }

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggleLargeText(): void {
    const next = !this.largeText();
    this.largeText.set(next);
    try {
      localStorage.setItem(LARGE_TEXT_KEY, String(next));
    } catch {
      // Ignora restricciones de almacenamiento
    }
  }

  toggleAutoVoice(): void {
    const next = !this.autoVoice();
    this.autoVoice.set(next);
    if (!next) {
      this.stopSpeaking();
    }
  }

  private greeting = this.messages()[0].text;
  private syncWelcome = effect(() => {
    const text = this.cat.one("chat")?.welcome || this.greeting;
    this.messages.update((ms) =>
      ms.map((m) => (m.id.startsWith("welcome") ? { ...m, text } : m)),
    );
  });
  clearConversation(): void {
    this.stopSpeaking();
    this.sessionId = this.generateSessionId();
    try {
      localStorage.setItem(SESSION_KEY, this.sessionId);
    } catch {
      // Ignora restricciones de almacenamiento
    }
    this.messages.set([
      {
        id: "welcome-" + Date.now(),
        sender: "bot",
        text:
          this.cat.one("chat")?.welcome ||
          "Empezamos de nuevo. ¿En qué te puedo orientar hoy?",
        timestamp: new Date(),
      },
    ]);
  }

  private publicPath(value: string): string | null {
    const path = "/" + value.trim().replace(/^\//, "").replace(/\/$/, "");
    return Object.hasOwn(KNOWN_ROUTES, path) ? path : null;
  }

  navigateTo(path: string, closeDrawerOnMobile = false): void {
    const cleanPath = this.publicPath(path);
    if (!cleanPath) return;
    void this.router.navigateByUrl(cleanPath).then(() => {
      const main = document.getElementById("main");
      main?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const label = KNOWN_ROUTES[cleanPath] || cleanPath;
    this.navigationNotice.set(`Te llevé a: ${label}`);
    setTimeout(() => {
      if (this.navigationNotice() === `Te llevé a: ${label}`) {
        this.navigationNotice.set(null);
      }
    }, 3500);

    if (
      this.isOpen() &&
      closeDrawerOnMobile &&
      window.matchMedia(
        "(max-width: 640px), (max-width: 960px) and (max-height: 520px)",
      ).matches
    ) {
      this.isOpen.set(false);
    }
  }

  async sendMessage(rawText: string): Promise<void> {
    const text = rawText.trim();
    if (!this.cat.enabled() || !text || this.loading()) return;

    const userMsg: SolareMessage = {
      id: "u-" + Date.now(),
      sender: "user",
      text,
      timestamp: new Date(),
    };

    this.messages.update((list) => [...list, userMsg]);
    const faq = this.cat
      .list("faq")
      .find((q) => q.question.toLowerCase() === text.toLowerCase());
    if (faq || this.cat.one("chat")?.mode === "Solo preguntas frecuentes") {
      this.messages.update((ms) => [
        ...ms,
        {
          id: "local-" + Date.now(),
          text:
            faq?.answer ||
            "Elige una pregunta frecuente en la página del asistente.",
          sender: "bot",
          timestamp: new Date(),
        },
      ]);
      return;
    }
    this.loading.set(true);

    try {
      const replyRaw = await this.callN8nWebhook(text);
      const parsed = this.parseBotResponse(replyRaw);

      const botMsg: SolareMessage = {
        id: "b-" + Date.now(),
        sender: "bot",
        text: parsed.cleanText,
        actions: parsed.actions,
        timestamp: new Date(),
      };

      this.messages.update((list) => [...list, botMsg]);

      if (parsed.autoNavPath) {
        this.navigateTo(parsed.autoNavPath, true);
      }

      if (this.autoVoice()) {
        this.speakMessage(botMsg);
      }
    } catch (err) {
      console.warn(
        "[Solare] Conexión no disponible.",
        err instanceof Error ? err.name : "Error",
      );
      const fallback = this.buildOfflineFallback(text);
      const botMsg: SolareMessage = {
        id: "b-" + Date.now(),
        sender: "bot",
        text: fallback.cleanText,
        actions: fallback.actions,
        timestamp: new Date(),
        isFallback: true,
      };
      this.messages.update((list) => [...list, botMsg]);

      if (fallback.autoNavPath) {
        this.navigateTo(fallback.autoNavPath, true);
      }

      if (this.autoVoice()) {
        this.speakMessage(botMsg);
      }
    } finally {
      this.loading.set(false);
    }
  }

  speakMessage(msg: SolareMessage): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (this.speakingId() === msg.id) {
      this.stopSpeaking();
      return;
    }

    window.speechSynthesis.cancel();
    const cleanForSpeech = msg.text
      .replace(/[*_`#>-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const utter = new SpeechSynthesisUtterance(cleanForSpeech);
    utter.lang = "es-PE";
    utter.rate = 0.94;
    utter.onend = () => {
      if (this.speakingId() === msg.id) this.speakingId.set(null);
    };
    utter.onerror = () => {
      if (this.speakingId() === msg.id) this.speakingId.set(null);
    };

    this.speakingId.set(msg.id);
    window.speechSynthesis.speak(utter);
  }

  stopSpeaking(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.speakingId.set(null);
  }

  startDictation(onResult: (transcript: string) => void): void {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as Record<string, unknown>)["SpeechRecognition"] ||
      (window as unknown as Record<string, unknown>)["webkitSpeechRecognition"];

    if (typeof SpeechRec !== "function") {
      this.messages.update((list) => [
        ...list,
        {
          id: "b-mic-" + Date.now(),
          sender: "bot",
          text: "Tu navegador no permite dictar por micrófono. Puedes escribir tu consulta o tocar los botones de ayuda.",
          timestamp: new Date(),
        },
      ]);
      return;
    }

    const rec = new (
      SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: {
          results?: Array<Array<{ transcript?: string }>>;
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      }
    )();

    rec.lang = "es-PE";
    rec.interimResults = false;
    this.listening.set(true);

    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript?.trim() || "";
      this.listening.set(false);
      if (spoken) onResult(spoken);
    };
    rec.onerror = () => this.listening.set(false);
    rec.onend = () => this.listening.set(false);
    rec.start();
  }

  private async callN8nWebhook(chatInput: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch(N8N_CHAT_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          action: "sendMessage",
          sessionId: this.sessionId,
          chatInput,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const rawBody = await res.text();
      if (!rawBody) {
        throw new Error("Respuesta vacía");
      }

      try {
        const json = JSON.parse(rawBody);
        const item = Array.isArray(json) ? json[0] : json;
        const extracted =
          item?.output ??
          item?.text ??
          item?.message ??
          item?.response ??
          item?.reply;
        if (typeof extracted === "string" && extracted.trim()) {
          return extracted;
        }
      } catch {
        return rawBody;
      }

      return rawBody;
    } finally {
      clearTimeout(timer);
    }
  }

  private parseBotResponse(raw: string): {
    cleanText: string;
    actions: SolareNavAction[];
    autoNavPath: string | null;
  } {
    const actions: SolareNavAction[] = [];
    let autoNavPath: string | null = null;

    let retired = false;
    const destination = (value: string) => {
      if (
        /^\/?(?:incidencia|seguimiento|reportes)(?:[/?#]|$)/.test(value.trim())
      )
        retired = true;
      return this.publicPath(value);
    };
    const autoRegex = /\[\[AUTO_NAV:([^\]]+)\]\]/g;
    let cleanText = raw.replace(autoRegex, (_, path: string) => {
      const target = destination(path);
      if (target) autoNavPath = target;
      return "";
    });

    const navRegex = /\[\[NAV:([^|\]]+)(?:\|([^\]]+))?\]\]/g;
    cleanText = cleanText.replace(
      navRegex,
      (_, rawPath: string, rawLabel?: string) => {
        const path = destination(rawPath);
        if (!path || actions.length >= 3) return "";
        const label = rawLabel?.trim() || KNOWN_ROUTES[path] || "Abrir sección";
        if (!actions.some((a) => a.path === path)) {
          actions.push({ path, label });
        }
        return "";
      },
    );

    cleanText = cleanText.replace(/\n{3,}/g, "\n\n").trim();

    if (
      retired ||
      /\/(incidencia|seguimiento|reportes)(?:[/?#\s.]|$)/.test(cleanText)
    ) {
      return {
        cleanText:
          "La consulta por código y el registro privado ya no están disponibles. En Comunidad puedes consultar y compartir avisos vecinales públicos.",
        actions: [{ path: "/comunidad", label: "Ver Comunidad" }],
        autoNavPath: null,
      };
    }
    if (!cleanText)
      cleanText = actions.length
        ? "Elige una sección para continuar."
        : "¿Qué sección deseas consultar?";
    return { cleanText, actions, autoNavPath };
  }

  private buildOfflineFallback(query: string): {
    cleanText: string;
    actions: SolareNavAction[];
    autoNavPath: string | null;
  } {
    const q = query.toLowerCase();
    const wantsAutoNav =
      q.includes("llévame") ||
      q.includes("llevame") ||
      q.includes("ábreme") ||
      q.includes("abreme") ||
      q.includes("ir a ") ||
      q.includes("abrir ");

    if (
      q.includes("emergencia") ||
      q.includes("auxilio") ||
      q.includes("policia") ||
      q.includes("policía") ||
      q.includes("bombero") ||
      q.includes("ambulancia") ||
      q.includes("samu") ||
      q.includes("teléfono") ||
      q.includes("telefono") ||
      q.includes("número") ||
      q.includes("numero")
    ) {
      return {
        cleanText:
          "En caso de emergencia inmediata en Perú, llama gratis a:\n• 105: Policía Nacional (PNP)\n• 116: Bomberos Voluntarios\n• 106: Ambulancia SAMU\n• 115: Defensa Civil (INDECI)\n\nSi hay cables caídos, aléjate 10 metros. Toca el botón de abajo para ver hospitales y comisarías cercanas.",
        actions: [
          { path: "/contactos", label: "Ir a Contactos de Emergencia" },
        ],
        autoNavPath: wantsAutoNav ? "/contactos" : null,
      };
    }

    if (q.includes("alerta") || q.includes("evacua")) {
      const path = q.includes("evacua") ? "/prevencion/evacuacion" : "/alertas";
      return {
        cleanText:
          "No pude consultar datos en vivo. Abre la sección para revisar la información disponible.",
        actions: [{ path, label: KNOWN_ROUTES[path] }],
        autoNavPath: wantsAutoNav ? path : null,
      };
    }
    if (
      q.includes("donar") ||
      q.includes("donación") ||
      q.includes("donacion") ||
      q.includes("yape") ||
      q.includes("plin") ||
      q.includes("caritas") ||
      q.includes("cáritas") ||
      q.includes("acopio")
    ) {
      return {
        cleanText:
          "Cari-Dad no recibe dinero directamente; te conectamos con canales oficiales:\n• Cáritas del Perú (campaña El Niño): Yape o Plin al 996 379 390 (confirma siempre el titular en su web oficial).\n• También puedes ver puntos de acopio en Trujillo, Banco de Alimentos, Cruz Roja y ADRA.\n\nToca el botón para ir a la sección de Donaciones.",
        actions: [{ path: "/donaciones", label: "Ir a Donaciones y Yape" }],
        autoNavPath: wantsAutoNav ? "/donaciones" : null,
      };
    }

    if (
      q.includes("incidencia") ||
      q.includes("comunidad") ||
      q.includes("report") ||
      q.includes("inund") ||
      q.includes("quebrada") ||
      q.includes("huaico") ||
      q.includes("desagüe") ||
      q.includes("luz") ||
      q.includes("agua") ||
      q.includes("vía") ||
      q.includes("via") ||
      q.includes("mapa")
    ) {
      return {
        cleanText:
          "En la sección Comunidad: reportes en el mapa puedes ver lo que están avisando tus vecinos (cortes de luz, agua, huaicos, vías bloqueadas o dengue), filtrar por zona y publicar lo que ves marcando el punto en el mapa.",
        actions: [
          { path: "/comunidad", label: "Ir a Comunidad (Reportes en el mapa)" },
        ],
        autoNavPath: wantsAutoNav ? "/comunidad" : null,
      };
    }

    if (q.includes("mochila")) {
      return {
        cleanText:
          "Tu mochila de emergencia debe tener agua, alimentos no perecibles, linterna, radio a pilas, botiquín, mascarillas, copia de documentos (DNI) y artículos para bebés o adultos mayores.\n\nEn la sección Mochila de Emergencia puedes ir marcando lo que ya tienes listo.",
        actions: [
          { path: "/prevencion/mochila", label: "Abrir Mochila de Emergencia" },
        ],
        autoNavPath: wantsAutoNav ? "/prevencion/mochila" : null,
      };
    }

    if (
      q.includes("dengue") ||
      q.includes("lluvia") ||
      q.includes("preven") ||
      q.includes("salud") ||
      q.includes("aviso") ||
      q.includes("senamhi")
    ) {
      return {
        cleanText:
          "Para prevenir el dengue elimina recipientes con agua estancada, tapa bien los depósitos y usa repelente. Si hay fiebre alta con dolor abdominal o vómitos, acude al centro de salud.\n\nTambién puedes revisar los avisos de SENAMHI y el plan familiar.",
        actions: [
          { path: "/prevencion/salud", label: "Ver Salud y Dengue" },
          { path: "/prevencion/avisos", label: "Ver Avisos Oficiales" },
          { path: "/prevencion/preparacion", label: "Ver Plan Familiar" },
        ],
        autoNavPath: wantsAutoNav ? "/prevencion/salud" : null,
      };
    }

    return {
      cleanText:
        "En este momento no pude conectarme con el servidor de Solare, pero puedo llevarte directamente a la sección que necesites:\n• Contactos de emergencia (105, 116, 106, 115)\n• Donaciones y Yape oficial\n• Comunidad: reportes en el mapa\n• Mochila de emergencia y prevención",
      actions: [
        { path: "/contactos", label: "Contactos de Emergencia" },
        { path: "/donaciones", label: "Donaciones y Yape" },
        { path: "/comunidad", label: "Comunidad (Reportes en el mapa)" },
        { path: "/prevencion/mochila", label: "Mochila de Emergencia" },
      ],
      autoNavPath: null,
    };
  }

  private getOrCreateSessionId(): string {
    try {
      const existing = localStorage.getItem(SESSION_KEY);
      if (existing) return existing;
      const created = this.generateSessionId();
      localStorage.setItem(SESSION_KEY, created);
      return created;
    } catch {
      return this.generateSessionId();
    }
  }

  private generateSessionId(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return "solare-" + crypto.randomUUID();
    }
    return (
      "solare-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9)
    );
  }

  private readLargeText(): boolean {
    try {
      return localStorage.getItem(LARGE_TEXT_KEY) === "true";
    } catch {
      return false;
    }
  }
}
