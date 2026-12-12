import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, switchMap, takeWhile, timer } from 'rxjs';
import { STATUS_FLOW, STATUS_LABELS, categoryLabel } from '../../core/labels';
import { RecentReport, clearRecent, loadRecent } from '../../core/recent-reports';
import { ReportApiService } from '../../core/report-api.service';
import { PublicReportTrackingResponse, ReportStatus } from '../../core/report.models';
import { groupTrackingCode, isValidTrackingCode, normalizeTrackingCode } from '../../core/tracking-code';
import { Icon } from '../../shared/icon';
import { TrackingTicket } from '../../shared/tracking-ticket';

type StepState = 'done' | 'current' | 'pending';

@Component({host:{class:'cd-incidencias'},
  selector: 'app-tracking-page',
  imports: [FormsModule, DatePipe, RouterLink, TrackingTicket, Icon],
  templateUrl: './tracking-page.html',
})
export class TrackingPage {
  protected readonly api = inject(ReportApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private lookupSubscription: Subscription | null = null;

  /** Viene de la ruta /seguimiento/:code. */
  readonly code = input<string>();

  protected readonly categoryLabel = categoryLabel;
  protected readonly statusLabels = STATUS_LABELS;
  protected codeInput = '';
  protected readonly recent = signal<RecentReport[]>(loadRecent());
  protected readonly groupCode = (code: string) => groupTrackingCode(code).join(' ');
  protected readonly loading = signal(false);
  protected readonly polling = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly report = signal<PublicReportTrackingResponse | null>(null);

  protected readonly steps = computed(() => {
    const current = this.report()?.status;
    if (!current || current === 'REJECTED') {
      return [];
    }
    const currentIndex = STATUS_FLOW.indexOf(current);
    return STATUS_FLOW.map((status, index) => ({
      status,
      state: (index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'pending') as StepState,
    }));
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.lookupSubscription?.unsubscribe());
    effect(() => {
      const fromRoute = this.code();
      if (fromRoute) {
        this.codeInput = fromRoute;
        this.lookup(fromRoute);
      }
    });
  }

  protected search(): void {
    const normalized = normalizeTrackingCode(this.codeInput);
    if (!isValidTrackingCode(normalized)) {
      this.report.set(null);
      this.errorMessage.set(
        'El código tiene 12 letras y números, sin la letra I, la O, el 0 ni el 1. Revisa e intenta de nuevo.',
      );
      return;
    }
    this.router.navigate(['/seguimiento', normalized]);
  }

  protected forgetRecent(): void {
    clearRecent();
    this.recent.set([]);
  }

  protected isRejected(status: ReportStatus): boolean {
    return status === 'REJECTED';
  }

  private lookup(raw: string): void {
    this.lookupSubscription?.unsubscribe();
    this.polling.set(false);
    const normalized = normalizeTrackingCode(raw);
    this.errorMessage.set(null);
    this.report.set(null);
    if (!isValidTrackingCode(normalized)) {
      this.errorMessage.set('Ese código no tiene el formato correcto. Debe tener 12 letras y números.');
      return;
    }

    this.loading.set(true);
    // Mientras el análisis esté en RECEIVED, consulta automáticamente cada 5 s.
    // El sondeo se limita a 12 intentos para no mantener solicitudes indefinidamente.
    this.lookupSubscription = timer(0, 5000).pipe(
      switchMap(() => this.api.getTracking(normalized)),
      takeWhile((response, index) => !this.api.link.demo && response.status === 'RECEIVED' && index < 11, true),
    ).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.report.set(response);
        this.polling.set(!this.api.link.demo && response.status === 'RECEIVED');
      },
      error: (message: string) => {
        this.loading.set(false);
        this.polling.set(false);
        this.errorMessage.set(message);
      },
      complete: () => this.polling.set(false),
    });
  }
}
