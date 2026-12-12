import { Connection } from "./connection";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import {
  ApiError,
  CreateIncidentRequest,
  CreateIncidentResponse,
  PublicReportTrackingResponse,
} from "./report.models";

@Injectable({ providedIn: "root" })
export class ReportApiService {
  private readonly http = inject(HttpClient);
  readonly link = inject(Connection);
  private readonly baseUrl = "/api/incidencias";

  createReport(
    request: CreateIncidentRequest,
  ): Observable<CreateIncidentResponse> {
    if (this.link.demo) return this.link.simulate(request);
    return this.http
      .post<CreateIncidentResponse>(`${this.baseUrl}/reports`, request, {
        headers: this.link.headers,
      })
      .pipe(
        catchError((error) => throwError(() => toUserMessage(error, "create"))),
      );
  }

  uploadEvidence(reportId: string, file: File): Observable<unknown> {
    if (this.link.demo) return throwError(() => "Fotos solo en vista previa");
    const form = new FormData();
    form.append("file", file, file.name);
    return this.http
      .post(
        `/api/incidencias/reports/${encodeURIComponent(reportId)}/evidence`,
        form,
        { headers: this.link.headers },
      )
      .pipe(
        catchError((error) => throwError(() => toUserMessage(error, "create"))),
      );
  }

  getTracking(code: string): Observable<PublicReportTrackingResponse> {
    if (this.link.demo) return this.link.lookup(code);
    return this.http
      .get<PublicReportTrackingResponse>(
        `${this.baseUrl}/public/reports/${encodeURIComponent(code)}`,
      )
      .pipe(
        catchError((error) =>
          throwError(() => toUserMessage(error, "tracking")),
        ),
      );
  }
}

export function toUserMessage(
  error: unknown,
  operation: "create" | "tracking",
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return "Ocurrió un error inesperado. Intenta de nuevo.";
  }
  if (error.status === 0) {
    return operation === "create"
      ? "No hay conexión con el servidor. Tu borrador sigue guardado en este equipo; vuelve a enviarlo cuando tengas señal."
      : "No hay conexión con el servidor. Revisa tu señal e intenta de nuevo.";
  }
  if (error.status === 429 && operation === "create") {
    const retryAfter = Number(error.headers.get("Retry-After"));
    return Number.isFinite(retryAfter) && retryAfter > 0
      ? `Has enviado varios reportes en poco tiempo. Espera ${retryAfter} segundos antes de intentarlo nuevamente.`
      : "Has enviado varios reportes en poco tiempo. Espera un momento antes de intentarlo nuevamente.";
  }
  if (error.status === 404 && operation === "tracking") {
    return "No encontramos un reporte con ese código. Revisa que tenga 12 caracteres.";
  }
  if (error.status === 400) {
    const body = error.error as Partial<ApiError> | null;
    return body?.message
      ? `Revisa los datos: ${body.message}`
      : "Revisa los datos del formulario.";
  }
  return "El servidor no pudo completar la solicitud. Intenta de nuevo en unos minutos.";
}
