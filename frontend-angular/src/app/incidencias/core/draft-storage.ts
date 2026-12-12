/** Guarda el borrador del reporte en este navegador para no perderlo si falla la señal. */
const KEY = 'caridad.report-draft.v1';

export interface ReportDraft {
  description: string;
  addressReference: string;
  occurredAt: string;
  latitude: number | null;
  longitude: number | null;
}

export function loadDraft(): ReportDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ReportDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: ReportDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Sin almacenamiento disponible (modo privado): el formulario sigue funcionando.
  }
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Ignorar.
  }
}
