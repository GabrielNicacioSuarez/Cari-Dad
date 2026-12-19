import { GlassNav } from './shared/glass-nav';
import { Catalog } from "./core/catalog";
import { Publications } from "./shared/publications";
import {
  Component,
  effect,
  inject,
  signal,
  isDevMode,
  computed,
} from "@angular/core";
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
  Router,
  NavigationEnd,
} from "@angular/router";
import { Api, slot } from "./core/api";
import { WeatherService, describe as describeWeather } from "./core/weather";
import { DecimalPipe } from "@angular/common";
import { Icon, Notice } from "./shared/ui";
import { SolareWidget } from "./shared/solare-widget";
@Component({
  selector: "app-root",
  imports: [GlassNav,
    DecimalPipe,
    Publications,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Icon,
    Notice,
    SolareWidget,
  ],
  templateUrl: "./app.html",
})
export class App {
  cat = inject(Catalog);
  router = inject(Router);
  currentUrl = signal(this.router.url);
  menuOpen = signal(false);
  isPrevention = computed(() => this.currentUrl().startsWith("/prevencion"));
  isCitizenAlerts = computed(
    () => this.currentUrl().split(/[?#]/)[0] === "/alertas",
  );
  readonly mainNavigation = [
    { path: "/", title: "Inicio" },
    { path: "/comunidad", title: "Comunidad" },
    { path: "/prevencion", title: "Prevención" },
    { path: "/alertas", title: "Alertas" },
    { path: "/clima", title: "Clima" },
    { path: "/actualidad", title: "Regiones" },
    { path: "/contactos", title: "Contactos" },
  ];
  weather = inject(WeatherService);
  describeWeather = describeWeather;
  api = inject(Api);
  config = slot();
  theme = signal(this.readTheme());
  online = signal(navigator.onLine);
  offlineReady = signal(false);
  readonly navigation = [
    { path: "preparacion", title: "Preparación familiar", icon: "home" },
    { path: "mochila", title: "Mochila de emergencia", icon: "bag" },
    { path: "avisos", title: "Avisos oficiales", icon: "bell" },
    { path: "mapas", title: "Mapas y planos", icon: "map" },
    { path: "evacuacion", title: "Evacuación y ayuda", icon: "pin" },
    { path: "salud", title: "Salud", icon: "heart" },
  ];
  constructor() {
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.currentUrl.set(e.urlAfterRedirects);
        this.menuOpen.set(false);
      }
    });
    effect(() => {
      document.documentElement.dataset["theme"] = this.theme();
      document.documentElement.style.colorScheme = this.theme();
    });
    if (!/^\/(admin|gestion)/.test(location.pathname)) void this.weather.load();
    effect(() => {
      const m = this.weather.mood();
      if (m) document.documentElement.dataset["weather"] = m;
      else delete document.documentElement.dataset["weather"];
    });
    this.api.load(this.config, "config");
    window.addEventListener("online", () => this.online.set(true));
    window.addEventListener("offline", () => this.online.set(false));
    effect(() => {
      if (
        !this.offlineStarted &&
        !isDevMode() &&
        "serviceWorker" in navigator
      ) {
        this.offlineStarted = true;
        this.prepareOffline();
      }
    });
  }
  private offlineStarted = false;
  private readTheme() {
    try {
      const t = localStorage.getItem("caridad.theme");
      if (t === "light" || t === "dark") return t;
    } catch {}
    return "light";
  }
  toggleTheme() {
    const next = this.theme() === "light" ? "dark" : "light";
    this.theme.set(next);
    try {
      localStorage.setItem("caridad.theme", next);
    } catch {}
  }
  skip(event: Event) {
    event.preventDefault();
    const main = document.getElementById("main");
    main?.focus();
    main?.scrollIntoView({ block: "start" });
  }
  private async prepareOffline() {
    try {
      // Retira los service workers anteriores (M2 y /prevencion) antes de registrar el único actual.
      for (const reg of await navigator.serviceWorker.getRegistrations())
        if (
          [
            location.origin + "/sw.js",
            location.origin + "/prevencion/sw.js",
          ].includes(reg.active?.scriptURL || "")
        )
          await reg.unregister();
      await navigator.serviceWorker.register("/caridad-sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller)
        await new Promise((r) =>
          navigator.serviceWorker.addEventListener("controllerchange", r, {
            once: true,
          }),
        );
      await Promise.all(
        ["guias", "mochila", "contexto", "territorios", "config"].map((p) =>
          this.api.request(p),
        ),
      );
      // Datos públicos que se guardan para la próxima vez sin conexión.
      await Promise.allSettled(
        ["/api/catalogo", "/api/avisos", "/api/alertas-emergencia", "/api/comunidad/posts"].map((u) =>
          fetch(u),
        ),
      );
      this.offlineReady.set(true);
    } catch {
      this.offlineReady.set(false);
    }
  }
}
