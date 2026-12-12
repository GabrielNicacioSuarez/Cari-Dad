/**
 * Enlaces con el módulo de prevención del equipo (guías, avisos de SENAMHI, mapas, mochila).
 * La dirección se cambia en <meta name="prevention-url"> de index.html al desplegar.
 */
const DEFAULT_PREVENTION_URL = '/prevencion';

export function preventionBase(): string {
  const meta = typeof document === 'undefined' ? null : document.querySelector('meta[name="prevention-url"]');
  const configured = meta?.getAttribute('content')?.trim().replace(/\/+$/, '');
  return configured || DEFAULT_PREVENTION_URL;
}

export interface PreventionLink {
  label: string;
  detail: string;
  url: string;
}

export function preventionLinks(): PreventionLink[] {
  const base = preventionBase();
  return [
    { label: 'Avisos oficiales', detail: 'Alertas de SENAMHI para tu zona', url: `${base}/avisos` },
    { label: 'Mochila de emergencia', detail: 'Qué tener listo en casa', url: `${base}/mochila` },
    { label: 'Mapas de inundación', detail: 'Zonas de riesgo y evacuación', url: `${base}/mapas` },
  ];
}
