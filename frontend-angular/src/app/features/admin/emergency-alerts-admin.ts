import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ZoneStore } from '../../core/api';
import { EmergencyAlert, phenomena, riskLevels, stages } from '../../core/emergency-alerts';
import { ZonePicker } from '../../shared/zone-picker';

const endpoint = '/api/gestion/alertas-emergencia';

@Component({
  imports: [FormsModule, RouterLink, ZonePicker],
  templateUrl: './emergency-alerts-admin.html',
  styleUrl: './prevention-admin.css'
})
export class EmergencyAlertsAdmin {
  private readonly http = inject(HttpClient);
  readonly zone = inject(ZoneStore);
  readonly levels = riskLevels;
  readonly phases = stages;
  readonly phenomena = phenomena;
  readonly session = signal<{admin: boolean; token: string} | null>(null);
  readonly rows = signal<EmergencyAlert[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly editing = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  draft = this.empty();
  confirmed = false;

  constructor() {
    void this.openSession();
  }

  start(alert?: EmergencyAlert) {
    if (this.busy()) return;
    this.error.set('');
    this.message.set('');
    this.confirmed = false;
    if (alert) {
      this.draft = {id: alert.id, revision: alert.revision, phenomenon: alert.phenomenon,
        phase: alert.phase, risk: alert.risk, title: alert.title, sector: alert.sector,
        detail: alert.detail, instructions: alert.instructions, hours: 6};
      this.zone.set({
        dep: alert.ubigeo.slice(0, 2), prov: alert.ubigeo.slice(0, 4), dist: alert.ubigeo,
        depName: alert.departamento, provName: alert.provincia, distName: alert.distrito, label: ''
      });
    } else {
      this.draft = {...this.empty(), id: crypto.randomUUID()};
    }
    this.editing.set(true);
  }

  async save() {
    const ubigeo = this.zone.zone().dist;
    if (!this.confirmed || !ubigeo || this.busy()) return;
    const {id, ...fields} = this.draft;
    await this.mutate(async token => {
      await firstValueFrom(this.http.put(endpoint + '/' + id, {...fields, ubigeo}, {headers: {'X-CSRF-TOKEN': token}}));
      this.editing.set(false);
      return 'Alerta publicada.';
    });
  }

  async close(alert: EmergencyAlert) {
    await this.mutate(async token => {
      await firstValueFrom(this.http.post(endpoint + '/' + alert.id + '/cerrar', {revision: alert.revision},
        {headers: {'X-CSRF-TOKEN': token}}));
      return 'Alerta cerrada. Ya no aparece en la vista pública.';
    });
  }

  private async openSession() {
    try {
      const session = await firstValueFrom(this.http.get<{admin: boolean; token: string}>('/api/sesion'));
      this.session.set(session);
      if (session.admin) await this.load();
    } catch {
      this.error.set('No se pudo consultar Gestión.');
    } finally {
      this.loading.set(false);
    }
  }

  private async load() {
    const result = await firstValueFrom(this.http.get<{rows: EmergencyAlert[]}>(endpoint));
    this.rows.set(result.rows);
  }

  private async mutate(operation: (token: string) => Promise<string>) {
    const token = this.session()?.token;
    if (!token || this.busy()) return;
    this.error.set('');
    this.message.set('');
    this.busy.set(true);
    try {
      this.message.set(await operation(token));
      try{localStorage.setItem("cd-alerts",String(Date.now()))}catch{}
      try {
        await this.load();
      } catch {
        this.error.set('Recarga la lista para consultar el estado actualizado.');
      }
    } catch (error) {
      const feedback = error instanceof HttpErrorResponse ? error.error?.error : undefined;
      this.error.set(typeof feedback === 'string' ? feedback : 'No se pudo completar la operación.');
    } finally {
      this.busy.set(false);
    }
  }

  private empty() {
    return {id: '', revision: 0, phenomenon: '', phase: '', risk: '', title: '', sector: '', detail: '', instructions: '', hours: 6};
  }
}
