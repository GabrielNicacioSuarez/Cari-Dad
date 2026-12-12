import { Injectable, inject } from "@angular/core";
import { Router } from "@angular/router";
import { of, throwError } from "rxjs";
import {
  AdminReportDetail,
  CreateIncidentRequest,
  ReportStatus,
  ReviewRequest,
  IncidentCategory,
} from "./report.models";
interface Config {
  live: boolean;
  configured: boolean;
  admin: boolean;
  email: string;
  token: string;
}
const seed: AdminReportDetail = {
  id: "ejemplo",
  trackingCode: "PRUEBA234567",
  description: "Ejemplo de acumulación de agua en una vía de Trujillo.",
  latitude: -8.1116,
  longitude: -79.0287,
  createdAt: "2026-12-10T15:00:00Z",
  occurredAt: null,
  addressReference: null,
  status: "RECEIVED",
  confirmedCategory: null,
  confirmedPriority: null,
  suggestedCategory: null,
  suggestedPriority: null,
  aiSummary: null,
  aiModel: null,
  aiConfidence: null,
  publicMessage: null,
  decisionNotes: null,
  reviewedBy: null,
  reviewedAt: null,
  history: [],
  evidence: [],
};

@Injectable({ providedIn: "root" })
export class Connection {
  config: Config = {
    live: false,
    configured: true,
    admin: false,
    email: "",
    token: "",
  };
  get demo() {
    return (
      !this.config.configured &&
      ["127.0.0.1", "localhost"].includes(location.hostname)
    );
  }
  get headers() {
    return { "X-CSRF-TOKEN": this.config.token };
  }
  private readonly key = "caridad.ensayo.v4";
  private sample: AdminReportDetail[] = [{ ...seed }];
  constructor() {
    try {
      const rows = JSON.parse(sessionStorage.getItem(this.key) || "null");
      if (Array.isArray(rows) && rows.length) this.sample = rows;
    } catch {}
  }
  private save() {
    try {
      sessionStorage.setItem(this.key, JSON.stringify(this.sample));
    } catch {}
  }
  simulate(request: CreateIncidentRequest) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const trackingCode = Array.from(
      crypto.getRandomValues(new Uint8Array(12)),
      (v) => alphabet[v % 32],
    ).join("");
    const reportId = crypto.randomUUID(),
      createdAt = new Date().toISOString();
    this.sample = [
      {
        ...seed,
        ...request.location,
        id: reportId,
        description: request.description,
        occurredAt: request.occurredAt,
        addressReference: request.addressReference,
        trackingCode,
        createdAt,
      },
      ...this.sample.filter((x) => x.id !== "ejemplo").slice(0, 4),
      this.sample.find((x) => x.id === "ejemplo") || seed,
    ];
    this.save();
    return of({
      reportId,
      trackingCode,
      createdAt,
      status: seed.status,
      suggestedCategory: null,
      suggestedPriority: null,
      aiSummary: null,
      aiConfidence: null,
      relatedReportsCount: null,
    });
  }
  lookup(code: string) {
    const r = this.sample.find((x) => x.trackingCode === code);
    return r
      ? of({
          trackingCode: code,
          status: r.status,
          category: r.confirmedCategory,
          createdAt: r.createdAt,
          lastUpdatedAt: r.reviewedAt || r.createdAt,
          publicNote: r.publicMessage,
        })
      : throwError(() => "Este código de prueba no existe en esta pestaña.");
  }
  list(status: ReportStatus | null, category: IncidentCategory | null = null) {
    const countsByStatus = {} as Record<ReportStatus, number>;
    for (const r of this.sample)
      countsByStatus[r.status] = (countsByStatus[r.status] || 0) + 1;
    const items = this.sample
      .filter(
        (x) =>
          (!status || x.status === status) &&
          (!category || x.confirmedCategory === category),
      )
      .map((x) => ({
        ...x,
        category: x.confirmedCategory,
        priority: x.confirmedPriority,
        descriptionPreview: x.description.slice(0, 110),
      }));
    return of({
      items,
      total: items.length,
      truncated: false,
      page: 0,
      size: 15,
      countsByStatus,
    });
  }
  detail(id: string, body?: ReviewRequest) {
    const r = this.sample.find((x) => x.id === id);
    if (!r) return throwError(() => "No existe este ejemplo.");
    if (body) {
      if (
        (body.status === "REJECTED" || body.status === "RESOLVED") &&
        !body.publicMessage?.trim()
      )
        return throwError(
          () => "Escribe un mensaje para el ciudadano antes de cerrar el caso.",
        );
      const changedAt = new Date().toISOString();
      r.history = [
        {
          previousStatus: r.status,
          newStatus: body.status,
          actor: "Demo",
          note: body.internalNote,
          changedAt,
        },
        ...r.history,
      ];
      Object.assign(r, {
        status: body.status,
        confirmedPriority: body.priority,
        confirmedCategory: body.category,
        publicMessage: body.publicMessage,
        decisionNotes: body.internalNote,
        reviewedAt: changedAt,
        reviewedBy: "Demo",
      });
      this.save();
    }
    return of({ ...r });
  }
}
export async function resolveConnection(privateRoute = false) {
  const link = inject(Connection),
    router = inject(Router);
  try {
    const r = await fetch("/api/incidencias/config", { cache: "no-store" });
    if (!r.ok) throw Error();
    link.config = await r.json();
    if (privateRoute && !link.demo && !(link.config.live && link.config.admin))
      return router.parseUrl("/gestion");
    if (!link.config.live && !link.demo)
      return router.parseUrl("/reportes/basico");
    return true;
  } catch {
    return router.parseUrl(privateRoute ? "/gestion" : "/reportes/basico");
  }
}
