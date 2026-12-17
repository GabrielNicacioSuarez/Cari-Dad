import {Component,Input} from '@angular/core';
import {Payload,Source} from '../core/api';
const ICONS:Record<string,string[]>={
  home:['M3 10l9-7 9 7v11H3z','M9 21v-8h6v8'],
  bell:['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9','M9 21h6'],
  map:['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z','M9 3v16M15 5v16'],
  bag:['M6 7h12a2 2 0 0 1 2 2v12H4V9a2 2 0 0 1 2-2z','M9 7V4h6v3M8 13h8v5H8z'],
  heart:['M20.8 4.6a5 5 0 0 0-7.1 0L12 6.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-9.3a5 5 0 0 0 0-7.1z'],
  donate:['M12 21s-7-4.4-9-8.6A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9 6.4C19 16.6 12 21 12 21z','M12 9v6M9 12h6'],
  copy:['M8 8h11v12H8z','M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1'],
  pin:['M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z','M9 9h6M12 6v6'],
  wind:['M3 8h11a2 2 0 1 0-2-2','M3 12h16a2 2 0 1 1-2 2','M3 16h9a2 2 0 1 1-2 2'],
  sun:['M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0','M12 2v2M12 20v2M2 12h2M20 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2'],
  moon:['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
  external:['M14 4h6v6M20 4l-9 9','M18 14v5H5V6h5'],
  shield:['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z','M9 12l2 2 4-4'],
  info:['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0','M12 11v5M12 8h.01'],
  refresh:['M20 11a8 8 0 0 0-14.9-3M4 5v3.5h3.5','M4 13a8 8 0 0 0 14.9 3M20 19v-3.5h-3.5'],
  lock:['M5 11h14v10H5z','M8 11V8a4 4 0 0 1 8 0v3'],
  water:['M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13z'],
  food:['M5 3v7M8 3v7M2 3v7h6M5 10v12M17 3v19M17 3c6 0 6 9 0 9'],
  cross:['M8 3h8v5h5v8h-5v5H8v-5H3V8h5z'],
  light:['M8 3h8l2 6-4 4v8h-4v-8L6 9z','M8 7h8'],
  radio:['M3 7h18v14H3zM5 7l13-5','M7 11h3M7 15h3M13 13h5v5h-5z'],
  shirt:['M8 3l4 3 4-3 6 5-4 4-2-2v11H8V10l-2 2-4-4z'],
  file:['M6 3h9l4 4v14H6z','M14 3v5h5M9 13h7M9 17h7'],
  phone:['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'],
  rain:['M7 15a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 8.5 3.25 3.25 0 0 1 17.5 15H7z','M8 18l-1 3M12 18l-1 3M16 18l-1 3'],
  wifi:['M2 8a16 16 0 0 1 20 0M5 12a10 10 0 0 1 14 0M9 16a4 4 0 0 1 6 0M12 20h.01'],
  offline:['M3 3l18 18M2 8a16 16 0 0 1 20 0M5 12a10 10 0 0 1 6-2M9 16a4 4 0 0 1 6 0M12 20h.01'],
};
@Component({selector:'app-icon',template:`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">@for(d of paths;track $index){<path [attr.d]="d"/>}</svg>`})
export class Icon {@Input()name='info';get paths(){return ICONS[this.name]||ICONS['info']}}
@Component({selector:'app-source',imports:[Icon],template:`@for(s of sources;track s.url){<div class="source"><strong>{{s.entity}}</strong> · {{s.period}}<br><a [href]="s.url" target="_blank" rel="noopener noreferrer">{{s.title}} <app-icon name="external"/><span class="sr-only"> (abre una pestaña nueva)</span></a><br>Revisión: {{s.reviewed}} · enlace oficial externo @if(s.verification==='unavailable'){<p>Recurso no disponible en la última comprobación. Enlace pendiente de revisión.</p>}</div>}`})
export class SourceBlock {@Input()source:Source|Source[]|undefined;get sources(){return !this.source?[]:Array.isArray(this.source)?this.source:[this.source]}}
@Component({selector:'app-notice',imports:[Icon],template:`<div class="notice" [class.warn]="warn" role="status"><app-icon [name]="warn?'info':'shield'"/><div><ng-content/></div></div>`})
export class Notice {@Input()warn=false}
@Component({selector:'app-data-state',imports:[Notice],template:`@if(data.loading){<p class="loading" role="status">Consultando información…</p>}@if(data.error){<app-notice [warn]="true">No se pudo consultar. Revisa tu conexión. La ausencia de resultados no está confirmada.</app-notice>}@if(data.cached){<app-notice [warn]="true">Copia sin conexión. La vigencia actual no pudo verificarse.</app-notice>}`})
export class DataState {@Input({required:true})data!:Payload}
@Component({selector:'app-empty',imports:[Icon],template:`<div class="empty"><app-icon name="map"/><h3>Información aún no disponible</h3><p><ng-content/></p><p>Las guías, el plan familiar y la mochila siguen disponibles.</p></div>`})
export class Empty {}
@Component({selector:'app-weather',template:`<svg viewBox="0 0 420 250" role="img" aria-labelledby="weather-title"><title id="weather-title">Esquema ilustrativo de mar cálido, humedad y lluvias en la costa</title><rect x="5" y="10" width="410" height="230" rx="24" fill="var(--surface-alt)" stroke="var(--line)"/><circle cx="320" cy="62" r="28" fill="var(--signal)"/><path d="M200 175l120-65 85 65v55H200z" fill="var(--river)" opacity=".24"/><path d="M15 170q100-24 196 5v55H15z" fill="var(--river)" opacity=".8"/><path d="M120 105C85 105 90 65 118 65c5-35 58-35 65-4 42-13 62 38 28 47z" fill="var(--surface)" stroke="var(--line)"/><g stroke="var(--river)" stroke-width="4" stroke-linecap="round"><path d="M145 124l-8 20M177 124l-8 20M209 124l-8 20"/></g><g stroke="var(--signal-shadow)" stroke-width="4" fill="none"><path d="M55 155q-12-18 0-34t0-34M85 155q-12-18 0-34t0-34"/></g><g fill="var(--ink)" font-family="inherit" font-size="15"><text x="115" y="35">Humedad y lluvias</text><text x="30" y="211" fill="var(--surface)">Mar más cálido</text><text x="265" y="211">Costa peruana</text></g></svg><p class="art-caption">Esquema ilustrativo · no es un pronóstico</p>`})
export class Weather {}