import { Catalog } from "../../core/catalog";
import { inject as useCatalog } from "@angular/core";
import { effect, computed } from "@angular/core";
import { Icon } from "../../shared/ui";
import { signal } from "@angular/core";
import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { EditorialPhoto } from "../../shared/editorial-photo";
import { stories } from "../../content/editorial";
@Component({
  styles: [
    ":host{display:flex;flex-direction:column}.tinted{padding-inline:4%;border-radius:28px;overflow:hidden}.tinted img{max-height:510px;border-radius:20px}",
  ],
  imports: [RouterLink, EditorialPhoto, Icon],
  templateUrl: "./home.html",
})
export class Home {
  count = signal<number | null>(null);
  hidden = signal<string[]>([]);
  cat = useCatalog(Catalog);
  config = computed(() => this.cat.one("home"));
  cover = computed(() => this.config() || this.previous());
  previous = signal<{ title: string; detail: string } | null>(null);
  ready = signal(false);
  canInstall = signal(false);
  private installEvent: { prompt: () => Promise<void> } | null = null;
  constructor() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(() => this.ready.set(true)).catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.installEvent = e as unknown as { prompt: () => Promise<void> };
      this.canInstall.set(true);
    });
    effect(() => {
      this.cat.tick();
      this.reload();
    });
  }
  install() {
    const ev = this.installEvent;
    if (!ev) return;
    this.installEvent = null;
    this.canInstall.set(false);
    void ev.prompt();
  }
  reload() {
    fetch("/api/alertas-emergencia", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => this.count.set(x?.rows?.length ?? null))
      .catch(() => this.count.set(null));
    fetch("/api/portada", { cache: "no-store" })
      .then((r) => r.json())
      .then((x) => {
        if (Array.isArray(x)) this.hidden.set(x);
      })
      .catch(() => {});
    fetch("/api/publicaciones", { cache: "no-store" })
      .then((r) => r.json())
      .then((rows) =>
        this.previous.set(
          rows.find((x: { section: string }) => x.section === "Portada") ||
            null,
        ),
      )
      .catch(() => {});
  }
  quick = [
    {
      icon: "bell",
      name: "Alertas en tu zona",
      label: "Prevención",
      path: "/alertas",
    },
    { icon: "sun", name: "Clima local", label: "Pronóstico", path: "/clima" },
    {
      icon: "bag",
      name: "Mi mochila",
      label: "Preparación",
      path: "/prevencion/mochila",
    },
    {
      icon: "cross",
      name: "Emergencias",
      label: "Contactos",
      path: "/contactos",
    },
  ];
  get featured() {
    return this.cat
      .news()
      .filter((s) => s.image || "revision" in s)
      .slice(0, 3);
  }
}
