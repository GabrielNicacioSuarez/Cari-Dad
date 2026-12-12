import { Connection } from "./connection";
import { of } from "rxjs";
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { Observable, catchError, tap, throwError } from "rxjs";
import {
  AdminReportDetail,
  EvidenceMetadata,
  AdminReportPage,
  AdminMapReports,
  IncidentCategory,
  RelatedReportsResponse,
  ReportStatus,
  ReviewRequest,
} from "./report.models";

@Injectable({ providedIn: "root" })
export class AdminApiService {
  private http = inject(HttpClient);
  readonly link = inject(Connection);
  private base = "/api/gestion/incidencias";
  loggedIn = () => this.link.demo || this.link.config.admin;
  list(status: ReportStatus | null, page: number): Observable<AdminReportPage> {
    if (this.link.demo) return this.link.list(status);
    const params: Record<string, string> = { page: String(page), size: "15" };
    if (status) params["status"] = status;
    return this.guarded(
      this.http.get<AdminReportPage>(`${this.base}/reports`, {
        headers: this.headers(),
        params,
      }),
    );
  }

  map(
    status: ReportStatus | null,
    category: IncidentCategory | null,
  ): Observable<AdminMapReports> {
    if (this.link.demo) return this.link.list(status, category);
    const params: Record<string, string> = {};
    if (status) params["status"] = status;
    if (category) params["category"] = category;
    return this.guarded(
      this.http.get<AdminMapReports>(`${this.base}/reports/map`, {
        headers: this.headers(),
        params,
      }),
    );
  }

  evidenceContent(reportId: string, evidenceId: string): Observable<Blob> {
    return this.guarded(
      this.http.get(
        `${this.base}/reports/${reportId}/evidence/${evidenceId}/content`,
        {
          headers: this.headers(),
          responseType: "blob",
        },
      ),
    );
  }

  detail(id: string): Observable<AdminReportDetail> {
    if (this.link.demo) return this.link.detail(id);
    return this.guarded(
      this.http.get<AdminReportDetail>(`${this.base}/reports/${id}`, {
        headers: this.headers(),
      }),
    );
  }

  related(id: string): Observable<RelatedReportsResponse> {
    if (this.link.demo) return of({ reportId: id, relatedReports: [] });
    return this.guarded(
      this.http.get<RelatedReportsResponse>(
        `${this.base}/reports/${id}/related`,
        { headers: this.headers() },
      ),
    );
  }

  review(id: string, request: ReviewRequest): Observable<AdminReportDetail> {
    if (this.link.demo) return this.link.detail(id, request);
    return this.guarded(
      this.http.patch<AdminReportDetail>(
        `${this.base}/reports/${id}/review`,
        request,
        { headers: this.headers() },
      ),
    );
  }

  private headers(): HttpHeaders {
    return new HttpHeaders(this.link.headers);
  }

  private guarded<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      catchError((error) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          location.replace("/gestion");
        }
        return throwError(() => adminMessage(error));
      }),
    );
  }
}

export function adminMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse))
    return "Ocurrió un error inesperado.";
  if (error.status === 0) return "No hay conexión con el servidor.";
  if (error.status === 401) return "La sesión venció. Vuelve a ingresar.";
  if (error.status === 503) return "Servicio de incidencias no disponible.";
  const detail = error.error as { message?: string; detail?: string } | null;
  return (
    detail?.message ?? detail?.detail ?? "No se pudo completar la operación."
  );
}
