import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { PlaceResult, searchPlaces } from '../core/geocode';
import { GeoPoint } from '../core/report.models';
import { Icon } from './icon';

/** Plaza de Armas de Trujillo: punto inicial del mapa. */
const TRUJILLO: L.LatLngTuple = [-8.1116, -79.0287];

@Component({
  selector: 'app-location-picker',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="picker-actions">
      <button type="button" class="btn-secondary btn-sm" (click)="useMyLocation()" [disabled]="locating()">
        <app-icon name="locate" />
        {{ locating() ? 'Buscando tu ubicación…' : 'Usar mi ubicación' }}
      </button>
      <span class="picker-hint">o haz clic en el mapa donde ocurre la incidencia</span>
    </div>
    <form class="picker-search" role="search" (submit)="$event.preventDefault(); search(q.value)">
      <label for="place-search" class="sr-only">Buscar una dirección o lugar</label>
      <input
        #q
        id="place-search"
        type="search"
        autocomplete="off"
        placeholder="Busca una calle o lugar. Ej. Av. España, Trujillo"
      />
      <button type="submit" class="btn-secondary btn-sm" [disabled]="searching()">
        {{ searching() ? 'Buscando…' : 'Buscar' }}
      </button>
    </form>
    @if (searchError()) {
      <p class="field-error" role="alert">{{ searchError() }}</p>
    }
    @if (results().length > 0) {
      <ul class="picker-results" aria-label="Resultados de la búsqueda">
        @for (place of results(); track place.label + place.latitude) {
          <li>
            <button type="button" (click)="choose(place)"><app-icon name="pin" /> {{ place.label }}</button>
          </li>
        }
      </ul>
    }
    @if (geoError()) {
      <p class="field-error" role="alert">{{ geoError() }}</p>
    }
    @if (accuracyNote()) {
      <p class="help" role="status">{{ accuracyNote() }}</p>
    }
    <div
      #mapEl
      class="map"
      [class.invalid]="invalid()"
      role="application"
      aria-label="Mapa para marcar la ubicación del incidente. Haz clic o arrastra el marcador."
    ></div>
    <p class="picker-coords" aria-live="polite">
      @if (value(); as point) {
        <app-icon name="pin" /> Ubicación marcada: {{ point.latitude.toFixed(5) }}, {{ point.longitude.toFixed(5) }}
      } @else {
        Aún no marcaste la ubicación.
      }
    </p>
  `,
})
export class LocationPicker implements OnDestroy {
  readonly value = model<GeoPoint | null>(null);
  /** Resalta el mapa en rojo cuando el formulario se envió sin ubicación. */
  readonly invalid = input(false);

  protected readonly locating = signal(false);
  protected readonly geoError = signal<string | null>(null);
  protected readonly accuracyNote = signal<string | null>(null);
  protected readonly searching = signal(false);
  protected readonly searchError = signal<string | null>(null);
  protected readonly results = signal<PlaceResult[]>([]);
  private locateAttempt = 0;
  private locationWatchId?: number;
  private locationTimers: ReturnType<typeof setTimeout>[] = [];

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private map?: L.Map;
  private marker?: L.Marker;

  constructor() {
    afterNextRender(() => this.initMap());

    effect(() => {
      const point = this.value();
      if (this.map && point) {
        this.placeMarker(point);
      }
    });
  }

  protected useMyLocation(): void {
    if (!window.isSecureContext) {
      this.geoError.set('El navegador solo permite compartir la ubicación en una conexión segura. Abre el sitio mediante HTTPS o desde localhost.');
      return;
    }
    if (!navigator.geolocation) {
      this.geoError.set('Tu navegador no ofrece el servicio de ubicación. Busca la dirección o marca el punto directamente en el mapa.');
      return;
    }
    if (this.locating()) return;

    this.clearLocationResources();
    const attempt = ++this.locateAttempt;
    let finished = false;
    const isCurrent = () => attempt === this.locateAttempt;
    this.locating.set(true);
    this.geoError.set(null);
    this.accuracyNote.set(null);

    const succeed = (position: GeolocationPosition) => {
      if (!isCurrent() || finished) return;
      finished = true;
      this.clearLocationResources();
      this.locating.set(false);
      this.geoError.set(null);
      const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      this.value.set(point);
      const accuracy = position.coords.accuracy;
      this.map?.setView([point.latitude, point.longitude], accuracy <= 100 ? 17 : accuracy <= 1000 ? 15 : 13);
      this.accuracyNote.set(
        accuracy > 200
          ? 'Tu ubicación es aproximada (±' + Math.round(accuracy) + ' m). Arrastra el marcador hasta el punto exacto.'
          : null,
      );
    };

    const fail = (error: GeolocationPositionError) => {
      if (!isCurrent() || finished) return;
      finished = true;
      this.clearLocationResources();
      console.warn('Geolocalización falló', error.code, error.message);
      this.locating.set(false);
      this.geoError.set(this.messageFor(error));
    };

    try {
      // watchPosition permite recibir una ubicación de red y no bloquearse esperando un GPS preciso.
      // El margen de 2 minutos acepta una posición reciente en equipos sin GPS integrado.
      this.locationWatchId = navigator.geolocation.watchPosition(
        succeed,
        (error) => {
          if (error.code === error.PERMISSION_DENIED) fail(error);
          else console.warn('El proveedor de ubicación aún no responde', error.code, error.message);
        },
        { enableHighAccuracy: false, timeout: 21000, maximumAge: 120000 },
      );

      // Si la ubicación de red tarda, solicitamos una segunda lectura con mayor precisión.
      this.locationTimers.push(setTimeout(() => {
        if (!isCurrent() || finished) return;
        navigator.geolocation.getCurrentPosition(
          succeed,
          (error) => {
            if (error.code === error.PERMISSION_DENIED) fail(error);
            else console.warn('La lectura de alta precisión no estuvo disponible', error.code, error.message);
          },
          { enableHighAccuracy: true, timeout: 17000, maximumAge: 60000 },
        );
      }, 2500));

      // Evita dejar el botón indefinidamente en estado de carga si el proveedor no responde.
      this.locationTimers.push(setTimeout(() => {
        const timeoutError = {
          code: 3,
          message: 'El proveedor de ubicación no respondió dentro del tiempo permitido.',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError;
        fail(timeoutError);
      }, 23000));
    } catch (cause) {
      const unavailable = {
        code: 2,
        message: cause instanceof Error ? cause.message : 'No se pudo iniciar la geolocalización.',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError;
      fail(unavailable);
    }
  }

  private clearLocationResources(): void {
    for (const timer of this.locationTimers) clearTimeout(timer);
    this.locationTimers = [];
    if (this.locationWatchId !== undefined && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.locationWatchId);
      this.locationWatchId = undefined;
    }
  }

  private cancelLocationLookup(): void {
    this.locateAttempt++;
    this.clearLocationResources();
    this.locating.set(false);
  }

  protected async search(query: string): Promise<void> {
    const text = query.trim();
    if (text.length < 3) {
      this.searchError.set('Escribe al menos 3 letras de la calle o el lugar.');
      return;
    }
    this.searching.set(true);
    this.searchError.set(null);
    this.results.set([]);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const places = await searchPlaces(text, controller.signal);
      this.results.set(places);
      if (places.length === 0) {
        this.searchError.set('No encontramos ese lugar. Prueba con otra calle o marca el punto en el mapa.');
      }
    } catch {
      this.searchError.set('No se pudo buscar ahora. Marca el punto en el mapa.');
    } finally {
      clearTimeout(timer);
      this.searching.set(false);
    }
  }

  protected choose(place: PlaceResult): void {
    this.cancelLocationLookup();
    this.results.set([]);
    this.geoError.set(null);
    this.accuracyNote.set(null);
    const point = { latitude: place.latitude, longitude: place.longitude };
    this.value.set(point);
    this.map?.setView([point.latitude, point.longitude], 17);
  }

  private messageFor(error: GeolocationPositionError): string {
    const browserHelp = 'En Edge, abre los permisos del sitio desde el icono a la izquierda de la dirección y permite «Ubicación». En Windows activa Configuración › Privacidad y seguridad › Ubicación › Servicios de ubicación.';
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'El navegador o Windows bloqueó el acceso a tu ubicación. ' + browserHelp + ' Después vuelve a intentarlo o selecciona el punto en el mapa.';
      case error.POSITION_UNAVAILABLE:
        return 'Windows o el navegador no pudieron calcular una ubicación. Comprueba que los servicios de ubicación estén activos y que Edge tenga permiso. ' + browserHelp + ' También puedes buscar la dirección o marcar el punto en el mapa.';
      case error.TIMEOUT:
        return 'La ubicación no respondió a tiempo. En computadoras suele ocurrir cuando Windows tiene desactivados los servicios de ubicación o no encuentra una señal de red. ' + browserHelp + ' Vuelve a intentarlo o busca la dirección en el mapa.';
      default:
        return 'No se pudo obtener la ubicación. Comprueba los permisos del navegador y los servicios de ubicación de Windows, o marca el punto manualmente en el mapa.';
    }
  }

  private initMap(): void {
    const start = this.value();
    this.map = L.map(this.mapEl().nativeElement, { zoomControl: true, scrollWheelZoom: false }).setView(
      start ? [start.latitude, start.longitude] : TRUJILLO,
      start ? 17 : 14,
    );

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(this.map);

    // En una página web la rueda del mouse debe seguir desplazando la página.
    // Solo se acerca el mapa con la rueda después de hacer clic en él.
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.cancelLocationLookup();
      this.geoError.set(null);
      this.accuracyNote.set(null);
      this.map?.scrollWheelZoom.enable();
      this.value.set({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    });
    this.map.on('mouseout blur', () => this.map?.scrollWheelZoom.disable());

    if (start) {
      this.placeMarker(start);
    }
  }

  private placeMarker(point: GeoPoint): void {
    const latLng: L.LatLngTuple = [point.latitude, point.longitude];
    if (!this.marker) {
      this.marker = L.marker(latLng, {
        draggable: true,
        keyboard: true,
        title: 'Ubicación del incidente',
        icon: L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] }),
      }).addTo(this.map!);
      this.marker.on('dragend', () => {
        const p = this.marker!.getLatLng();
        this.value.set({ latitude: p.lat, longitude: p.lng });
      });
    } else {
      this.marker.setLatLng(latLng);
    }
  }

  ngOnDestroy(): void {
    this.cancelLocationLookup();
    this.map?.remove();
  }
}
