import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { groupTrackingCode } from '../core/tracking-code';
import { Icon } from './icon';

@Component({
  selector: 'app-tracking-ticket',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ticket">
      <p class="ticket-label" id="ticket-label">Tu código de seguimiento</p>
      <p class="ticket-code" aria-labelledby="ticket-label">
        @for (group of groups(); track $index) {
          <span>{{ group }}</span>
        }
      </p>
      <div class="ticket-actions">
        <button type="button" class="ticket-btn" (click)="copyCode()">
          <app-icon [name]="codeCopied() ? 'check' : 'copy'" />
          {{ codeCopied() ? 'Código copiado' : 'Copiar código' }}
        </button>
        <button type="button" class="ticket-btn ticket-btn-ghost" (click)="copyLink()">
          <app-icon [name]="linkCopied() ? 'check' : 'link'" />
          {{ linkCopied() ? 'Enlace copiado' : 'Copiar enlace' }}
        </button>
      </div>
    </div>
  `,
})
export class TrackingTicket {
  readonly code = input.required<string>();
  protected readonly groups = computed(() => groupTrackingCode(this.code()));
  protected readonly codeCopied = signal(false);
  protected readonly linkCopied = signal(false);

  protected copyCode(): Promise<void> {
    return this.copy(this.code(), this.codeCopied);
  }

  protected copyLink(): Promise<void> {
    return this.copy(`${window.location.origin}/seguimiento/${this.code()}`, this.linkCopied);
  }

  private async copy(text: string, flag: ReturnType<typeof signal<boolean>>): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      flag.set(true);
      setTimeout(() => flag.set(false), 2500);
    } catch {
      flag.set(false);
    }
  }
}
