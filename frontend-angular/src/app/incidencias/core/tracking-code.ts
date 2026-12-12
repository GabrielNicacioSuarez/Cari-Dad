/** Mismo alfabeto que el backend: sin I, O, 0 ni 1 para evitar confusiones. */
const TRACKING_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{12}$/;

/** Quita espacios y guiones y pasa a mayúsculas: "54lh-3mjb gd6s" → "54LH3MJBGD6S". */
export function normalizeTrackingCode(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

export function isValidTrackingCode(code: string): boolean {
  return TRACKING_CODE_PATTERN.test(code);
}

/** Agrupa de 4 en 4 para leerlo o dictarlo: "54LH 3MJB GD6S". */
export function groupTrackingCode(code: string): string[] {
  return code.match(/.{1,4}/g) ?? [code];
}
