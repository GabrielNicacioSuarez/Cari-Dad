import {
  Injectable,
  signal,
  computed,
  DestroyRef,
  inject,
} from "@angular/core";
import { stories, AidStory } from "../content/editorial";

export interface RecordItem {
  kind: string;
  id: string;
  visible: boolean;
  revision: number;
  data: Record<string, string>;
}
export function combine(
  kind: string,
  base: any[],
  rows: RecordItem[],
  admin = false,
) {
  const source = new Map(base.map((x) => [String(x.id), x]));
  const result: any[] = [];
  for (const r of rows) {
    if (r.kind !== kind) continue;
    const old = source.get(r.id);
    source.delete(r.id);
    if (!r.visible && !admin) continue;
    const x = {
      ...old,
      ...r.data,
      id: r.id,
      visible: r.visible,
      revision: r.revision,
    };
    if (kind === "org") {
      x.legalName = x.name;
      x.accounts =
        old?.name === x.name && old.url === x.url ? old.accounts : [];
    }
    if (kind === "point" || kind === "place") {
      x.lat = Number(x.lat);
      x.lng = Number(x.lng);
    }
    if (kind === "place") {
      x.dial = x.phone.replace(/[^+0-9]/g, "");
      x.verificado = false;
    }
    if (kind === "news")
      x.departments = x.regions.split(",").map((t: string) => t.trim());
    result.push(x);
  }
  return result.concat([...source.values()]);
}

@Injectable({ providedIn: "root" })
export class Catalog {
  rows = signal<RecordItem[]>([]);
  tick = signal(0);
  private sequence = 0;
  constructor() {
    const reload = () => void this.load();
    const notify = (e: StorageEvent) => {
      if (e.key === "cd-refresh" || e.key === "cd-alerts") reload();
    };
    window.addEventListener("focus", reload);
    window.addEventListener("storage", notify);
    const timer = setInterval(() => {
      if (!document.hidden) reload();
    }, 30000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      window.removeEventListener("focus", reload);
      window.removeEventListener("storage", notify);
    });
    reload();
  }
  async load() {
    const n = ++this.sequence;
    try {
      const res = await fetch("/api/catalogo", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (n === this.sequence && Array.isArray(data)) {
        if (JSON.stringify(data) !== JSON.stringify(this.rows()))
          this.rows.set(data);
        this.tick.update((x) => x + 1);
      }
    } catch {}
  }
  announce() {
    try {
      localStorage.setItem("cd-refresh", String(Date.now()));
    } catch {}
    void this.load();
  }
  list(kind: string, base: any[] = []) {
    return combine(kind, base, this.rows());
  }
  one(kind: string) {
    return this.list(kind)[0];
  }
  news = computed<AidStory[]>(() => this.list("news", stories));
  unit = computed(() => this.one("weather")?.unit || "°C");
  temp(n: number) {
    return this.unit() === "°F" ? n * 1.8 + 32 : n;
  }
  enabled = computed(() => this.one("chat")?.mode !== "Desactivado");
}
