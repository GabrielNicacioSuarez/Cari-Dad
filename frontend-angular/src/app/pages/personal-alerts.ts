import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { fromEvent,filter,merge,catchError, exhaustMap, firstValueFrom, map, of, startWith, switchMap, timeout, timer } from 'rxjs';
import { Zone, ZoneStore, limaDate } from '../core/api';
import { EmergencyAlert, phenomena, riskLevels, stages } from '../core/emergency-alerts';
import { districtAt, DistrictBoundary } from '../core/district-location';
import { Icon } from '../shared/ui';
import { ZonePicker } from '../shared/zone-picker';

const savedZoneKey = 'm2.alerts.savedZone';

type Feed = { rows: EmergencyAlert[]; state: 'loading' | 'ready' | 'error' };

const simulation: EmergencyAlert[] = [
  {
    id: 'demo-huaico', ubigeo: '130102', departamento: 'La Libertad', provincia: 'Trujillo', distrito: 'El Porvenir',
    phenomenon: 'Huaico', title: 'Huaico en curso', sector: 'Cruce de práctica A',
    detail: 'En esta simulación, el flujo alcanza un cruce y afecta el tránsito del sector.',
    instructions: 'Aléjate del cauce y sigue la ruta indicada por el equipo del ejercicio.',
    phase: 'En curso', risk: 'Alto', status: 'En curso', updated_ms: 0, expires_ms: 0, revision: 1
  },
  {
    id: 'demo-desborde', ubigeo: '130102', departamento: 'La Libertad', provincia: 'Trujillo', distrito: 'El Porvenir',
    phenomenon: 'Desborde de quebrada', title: 'Posible desborde en las próximas horas', sector: 'Sector de práctica B',
    detail: 'En esta simulación, el nivel del agua sube y podría alcanzar el paso del sector.',
    instructions: 'Evita el paso señalado y mantente atento a las instrucciones del equipo del ejercicio.',
    phase: 'Inminente', risk: 'Moderado', status: 'Inminente', updated_ms: 0, expires_ms: 0, revision: 1
  },
  {
    id: 'demo-inundacion', ubigeo: '200101', departamento: 'Piura', provincia: 'Piura', distrito: 'Piura',
    phenomenon: 'Inundación', title: 'Inundación localizada en curso', sector: 'Vía de práctica C',
    detail: 'En esta simulación, el agua cubre una vía de acceso y se ha restringido el tránsito.',
    instructions: 'Evita el tramo anegado y sigue el desvío indicado para el ejercicio.',
    phase: 'En curso', risk: 'Bajo', status: 'En curso', updated_ms: 0, expires_ms: 0, revision: 1
  }
];

@Component({
  selector: 'app-personal-alerts',
  imports: [FormsModule, RouterLink, Icon, ZonePicker],
  templateUrl: './personal-alerts.html',
  styleUrl: './personal-alerts.css'
})
export class PersonalAlerts {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy = inject(DestroyRef);
  private boundaries?: DistrictBoundary[];
  readonly zone = inject(ZoneStore);
  readonly locating = signal(false);
  readonly locationMessage = signal('');
  readonly demo = toSignal(this.route.queryParamMap.pipe(map(params => params.get('demo') === '1')), {initialValue: false});
  readonly stages = stages;
  readonly riskLevels = riskLevels;
  readonly phenomena = phenomena;
  readonly phase = signal('');
  readonly level = signal('');
  readonly event = signal('');
  readonly saved = signal(this.readSavedZone());
  readonly feedback = signal('');
  readonly savedCode = computed(() => {
    const zone = this.saved();
    return zone ? zone.dist || zone.prov || zone.dep : '';
  });

  private readonly criteria = computed(() => ({ demo: this.demo(), ubigeo: this.zone.code() }));
  readonly feed = toSignal(toObservable(this.criteria).pipe(
    switchMap(({ demo, ubigeo }) => {
      if (demo) {
        const result: Feed = {rows: simulation.filter(alert => alert.ubigeo.startsWith(ubigeo)), state: 'ready'};
        return of(result);
      }
      const loading: Feed = {rows: [], state: 'loading'};
      return merge(timer(0, 30_000),fromEvent<StorageEvent>(window,"storage").pipe(filter(e=>e.key==="cd-alerts")),fromEvent(window,"focus")).pipe(
        exhaustMap(() => this.http.get<{rows: EmergencyAlert[]}>('/api/alertas-emergencia', {params: {ubigeo}}).pipe(
          map(({rows}): Feed => ({rows, state: 'ready'})),
          catchError(() => of<Feed>({rows: [], state: 'error'}))
        )),
        startWith(loading)
      );
    })
  ), {initialValue: {rows: [], state: 'loading'} as Feed});

  readonly visible = computed(() => this.feed().rows
    .filter(alert => (!this.phase() || alert.phase === this.phase()) &&
      (!this.level() || alert.risk === this.level()) &&
      (!this.event() || alert.phenomenon === this.event()))
    .sort((first, second) => riskLevels.indexOf(first.risk) - riskLevels.indexOf(second.risk) ||
      Number(second.phase === 'En curso') - Number(first.phase === 'En curso') ||
      second.updated_ms - first.updated_ms));

  constructor() {
    const saved = this.saved();
    if (saved && !this.zone.code() && this.route.snapshot.queryParamMap.get('demo') !== '1') this.zone.set(saved);
  }

  async useLocation() {
    if (!navigator.geolocation) {
      this.locationMessage.set('La ubicación no está disponible aquí. Elige tu distrito en los filtros.');
      return;
    }
    if (this.locating()) return;
    this.locating.set(true);
    this.locationMessage.set('');
    const previousZone = this.zone.code();
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10_000 })
      );
      if (this.destroy.destroyed) return;
      const boundaries = this.boundaries ??= await firstValueFrom(
        this.http.get<DistrictBoundary[]>('/api/limites-distritales-inei-2024').pipe(timeout(15_000))
      );
      if (this.destroy.destroyed || this.zone.code() !== previousZone) return;
      const { longitude, latitude, accuracy } = position.coords;
      const district = districtAt(boundaries, longitude, latitude, accuracy);
      if (!district) {
        this.locationMessage.set('No pudimos identificar el distrito con suficiente precisión. Elígelo en los filtros.');
        return;
      }
      const { ubigeo, department, province } = district;
      this.zone.set({
        dep: ubigeo.slice(0, 2), prov: ubigeo.slice(0, 4), dist: ubigeo,
        depName: department, provName: province, distName: district.district, label: ''
      });
      this.locationMessage.set('Distrito seleccionado: ' + district.district + '.');
    } catch (error) {
      if (this.destroy.destroyed) return;
      this.locationMessage.set((error as GeolocationPositionError)?.code === 1
        ? 'El permiso de ubicación no está disponible. Puedes elegir tu distrito en los filtros.'
        : 'No pudimos consultar tu ubicación. Inténtalo otra vez o elige tu distrito en los filtros.');
    } finally {
      if (!this.destroy.destroyed) this.locating.set(false);
    }
  }

  date(timestamp: number) {
    return limaDate(new Date(timestamp).toISOString());
  }

  resetFilters() {
    this.phase.set('');
    this.level.set('');
    this.event.set('');
  }

  showAllExamples() {
    this.zone.department('', '');
    this.resetFilters();
  }

  saveZone() {
    const zone = this.zone.zone();
    if (!zone.dep) return;
    try {
      localStorage.setItem(savedZoneKey, JSON.stringify(zone));
      this.saved.set(zone);
      this.feedback.set('Zona guardada en este navegador.');
    } catch {
      this.feedback.set('No se pudo guardar la zona.');
    }
  }

  clearSavedZone() {
    try {
      localStorage.removeItem(savedZoneKey);
      this.saved.set(null);
      this.feedback.set('Zona guardada eliminada.');
    } catch {
      this.feedback.set('No se pudo quitar la zona guardada.');
    }
  }

  private readSavedZone(): Zone | null {
    try {
      const zone = JSON.parse(localStorage.getItem(savedZoneKey) ?? 'null');
      if (typeof zone?.dep === 'string' && /^\d{2}$/.test(zone.dep)) return zone;
    } catch {}
    return null;
  }
}
