import { IncidentCategory } from './report.models';

/** Reportes enviados desde este navegador. Se guardan solo en este equipo, nunca en el servidor. */
const KEY = 'caridad.recent-reports.v1';
const MAX_ITEMS = 5;
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{12}$/;

export interface RecentReport {
  code: string;
  createdAt: string;
  category: IncidentCategory | null;
}

export function loadRecent(): RecentReport[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is RecentReport =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as RecentReport).code === 'string' &&
          CODE_PATTERN.test((item as RecentReport).code) &&
          typeof (item as RecentReport).createdAt === 'string',
      )
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function rememberReport(entry: RecentReport): void {
  try {
    const rest = loadRecent().filter((item) => item.code !== entry.code);
    sessionStorage.setItem(KEY, JSON.stringify([entry, ...rest].slice(0, MAX_ITEMS)));
  } catch {
    // Sin almacenamiento disponible: el código igual se muestra en pantalla.
  }
}

export function clearRecent(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Ignorar.
  }
}
