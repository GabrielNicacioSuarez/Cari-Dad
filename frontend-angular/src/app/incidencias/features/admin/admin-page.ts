import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, map, of } from 'rxjs';
import * as L from 'leaflet';
import { AdminApiService } from '../../core/admin-api.service';
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS, categoryLabel } from '../../core/labels';
import {
  AdminReportDetail,
  AdminReportPage,
  AdminMapReport,
  EvidenceMetadata,
  IncidentCategory,
  IncidentPriority,
  RelatedReportItem,
  ReportStatus,
} from '../../core/report.models';
import { groupTrackingCode } from '../../core/tracking-code';
import { Icon } from '../../shared/icon';

interface EvidencePreview {
  metadata: EvidenceMetadata;
  previewUrl: string;
}

const ACTIONS: { status: ReportStatus; label: string }[] = [
  { status: 'UNDER_REVIEW', label: 'Tomar en revisión' },
  { status: 'VERIFIED', label: 'Verificar' },
  { status: 'IN_PROGRESS', label: 'Derivar a atención' },
  { status: 'RESOLVED', label: 'Marcar resuelto' },
  { status: 'REJECTED', label: 'No procede' },
];

@Component({host:{class:'cd-incidencias'},
  selector: 'app-admin-page',
  imports: [FormsModule, DatePipe, DecimalPipe, Icon],
  templateUrl: './admin-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPage {
  protected readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mapEl = viewChild<ElementRef<HTMLDivElement>>('detailMap');
  private readonly overviewMapEl = viewChild<ElementRef<HTMLDivElement>>('overviewMap');
  private map?: L.Map;
  private overviewMap?: L.Map;

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly categories = Object.entries(CATEGORY_LABELS) as [IncidentCategory, string][];
  protected readonly priorities = Object.entries(PRIORITY_LABELS) as [IncidentPriority, string][];
  protected readonly actions = ACTIONS;
  protected readonly filters: { value: ReportStatus | null; label: string }[] = [
    { value: null, label: 'Todos' },
    { value: 'AI_ANALYZED', label: 'Por revisar' },
    { value: 'UNDER_REVIEW', label: 'En revisión' },
    { value: 'VERIFIED', label: 'Verificados' },
    { value: 'IN_PROGRESS', label: 'En atención' },
    { value: 'RESOLVED', label: 'Resueltos' },
    { value: 'REJECTED', label: 'No proceden' },
  ];
  protected readonly categoryLabel = categoryLabel;
  protected readonly group = (code: string) => groupTrackingCode(code).join(' ');


  protected mapStatus: ReportStatus | '' = '';
  protected mapCategory: IncidentCategory | '' = '';
  protected reviewer = '';
  protected publicMessage = '';
  protected internalNote = '';
  protected categoryChoice: IncidentCategory | '' = '';
  protected priorityChoice: IncidentPriority | '' = '';

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<AdminReportPage | null>(null);
  protected readonly mapItems = signal<AdminMapReport[]>([]);
  protected readonly mapTotal = signal(0);
  protected readonly mapTruncated = signal(false);
  protected readonly mapLoading = signal(false);
  protected readonly mapError = signal<string | null>(null);
  protected readonly filter = signal<ReportStatus | null>(null);
  protected readonly pageIndex = signal(0);
  protected readonly selected = signal<AdminReportDetail | null>(null);
  protected readonly related = signal<RelatedReportItem[] | null>(null);
  protected readonly evidencePreviews = signal<EvidencePreview[]>([]);
  protected readonly evidenceLoading = signal(false);
  protected readonly evidenceError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saved = signal(false);

  constructor() {
    if (this.api.loggedIn()) {
      this.reload();
      this.loadMap();
    }

    effect(() => {
      const detail = this.selected();
      const el = this.mapEl();
      this.map?.remove();
      this.map = undefined;
      if (!detail || !el) return;
      const center: L.LatLngTuple = [detail.latitude, detail.longitude];
      this.map = L.map(el.nativeElement, { scrollWheelZoom: false, zoomControl: true }).setView(center, 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(this.map);
      L.circleMarker(center, { radius: 10, color: '#b42318', fillColor: '#b42318', fillOpacity: 0.8 }).addTo(this.map);
    });
    effect(() => {
      const reports = this.mapItems();
      const element = this.overviewMapEl();
      this.overviewMap?.remove();
      this.overviewMap = undefined;
      if (!element) return;

      const overview = L.map(element.nativeElement, { scrollWheelZoom: false, zoomControl: true })
        .setView([-8.1116, -79.0288], 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(overview);

      const markers = L.featureGroup();
      for (const report of reports) {
        const position: L.LatLngTuple = [report.latitude, report.longitude];
        const marker = L.circleMarker(position, {
          radius: report.priority === 'CRITICAL' || report.priority === 'HIGH' ? 9 : 7,
          color: '#172d3b',
          weight: 2,
          fillColor: this.markerColor(report.status),
          fillOpacity: 0.9,
        });
        marker.bindTooltip(
          `${this.statusLabels[report.status].title} · ${this.categoryLabel(report.category)}`,
        );
        marker.on('click', () => this.open(report.id));
        marker.addTo(markers);
      }
      markers.addTo(overview);
      if (reports.length > 0) {
        overview.fitBounds(markers.getBounds().pad(0.16), { maxZoom: 15 });
      }
      this.overviewMap = overview;
    });

    this.destroyRef.onDestroy(() => {
      this.map?.remove();
      this.overviewMap?.remove();
      this.clearEvidencePreviews();
    });
  }

  protected loadMap(): void {
    this.mapLoading.set(true);
    this.mapError.set(null);
    const status = this.mapStatus || null;
    const category = this.mapCategory || null;
    this.api.map(status, category).subscribe({
      next: (result) => {
        this.mapItems.set(result.items);
        this.mapTotal.set(result.total);
        this.mapTruncated.set(result.truncated);
        this.mapLoading.set(false);
      },
      error: (message: string) => {
        this.mapItems.set([]);
        this.mapTotal.set(0);
        this.mapTruncated.set(false);
        this.mapLoading.set(false);
        this.mapError.set(message);
      },
    });
  }

  protected markerColor(status: ReportStatus): string {
    switch (status) {
      case 'RESOLVED':
        return '#21744e';
      case 'REJECTED':
        return '#6b7280';
      case 'IN_PROGRESS':
        return '#d97706';
      case 'VERIFIED':
        return '#17658c';
      default:
        return '#b42318';
    }
  }

  protected setFilter(value: ReportStatus | null): void {
    this.filter.set(value);
    this.pageIndex.set(0);
    this.reload();
  }

  protected goTo(index: number): void {
    this.pageIndex.set(index);
    this.reload();
  }

  protected totalPages(): number {
    const p = this.page();
    return p ? Math.max(1, Math.ceil(p.total / p.size)) : 1;
  }

  protected count(value: ReportStatus | null): number {
    const counts = this.page()?.countsByStatus;
    if (!counts) return 0;
    return value ? (counts[value] ?? 0) : Object.values(counts).reduce((a, b) => a + b, 0);
  }

  protected reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.filter(), this.pageIndex()).subscribe({
      next: (page) => {
        this.page.set(page);
        this.loading.set(false);
      },
      error: (message: string) => {
        this.loading.set(false);
        this.error.set(message);
      },
    });
  }

  protected open(id: string): void {
    this.clearEvidencePreviews();
    this.saveError.set(null);
    this.saved.set(false);
    this.related.set(null);
    this.api.detail(id).subscribe({
      next: (detail) => {
        this.fill(detail);
        this.loadEvidencePreviews(detail);
        this.api.related(id).subscribe({
          next: (r) => this.related.set(r.relatedReports),
          error: () => this.related.set([]),
        });
      },
      error: (message: string) => this.error.set(message),
    });
  }

  protected close(): void {
    this.clearEvidencePreviews();
    this.selected.set(null);
  }

  protected apply(status: ReportStatus): void {
    const detail = this.selected();
    if (!detail) return;
    this.saving.set(true);
    this.saveError.set(null);
    this.saved.set(false);
    this.api
      .review(detail.id, {
        status,
        category: this.categoryChoice || null,
        priority: this.priorityChoice || null,
        publicMessage: this.publicMessage.trim() || null,
        internalNote: this.internalNote.trim() || null,
        reviewer: this.reviewer.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.saved.set(true);
          this.fill(updated);
          this.reload();
          this.loadMap();
        },
        error: (message: string) => {
          this.saving.set(false);
          this.saveError.set(message);
        },
      });
  }

  protected openRelated(item: RelatedReportItem): void {
    this.open(item.reportId);
  }

  private loadEvidencePreviews(detail: AdminReportDetail): void {
    const evidence = detail.evidence ?? [];
    if (!evidence.length) return;

    this.evidenceLoading.set(true);
    const requests = evidence.map((metadata) =>
      this.api.evidenceContent(detail.id, metadata.id).pipe(
        map((blob) => ({ metadata, previewUrl: URL.createObjectURL(blob) } as EvidencePreview)),
        catchError(() => of(null)),
      ),
    );

    forkJoin(requests).subscribe((results) => {
      const previews = results.filter((item): item is EvidencePreview => item !== null);
      if (this.selected()?.id !== detail.id) {
        previews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return;
      }
      this.evidencePreviews.set(previews);
      this.evidenceLoading.set(false);
      if (previews.length !== evidence.length) {
        this.evidenceError.set('Algunas fotografías no pudieron cargarse. Comprueba que los archivos sigan disponibles.');
      }
    });
  }

  private clearEvidencePreviews(): void {
    for (const item of this.evidencePreviews()) {
      URL.revokeObjectURL(item.previewUrl);
    }
    this.evidencePreviews.set([]);
    this.evidenceLoading.set(false);
    this.evidenceError.set(null);
  }

  private fill(detail: AdminReportDetail): void {
    this.selected.set(detail);
    this.categoryChoice = detail.confirmedCategory ?? detail.suggestedCategory ?? '';
    this.priorityChoice = detail.confirmedPriority ?? detail.suggestedPriority ?? '';
    this.internalNote = detail.decisionNotes ?? '';
    this.publicMessage = detail.publicMessage ?? '';
    this.reviewer = detail.reviewedBy ?? this.reviewer;
  }
}
