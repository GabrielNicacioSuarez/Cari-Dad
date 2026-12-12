import { groupTrackingCode, isValidTrackingCode, normalizeTrackingCode } from './tracking-code';

describe('tracking-code', () => {
  it('normaliza espacios, guiones y minúsculas', () => {
    expect(normalizeTrackingCode(' 54lh-3mjb gd6s ')).toBe('54LH3MJBGD6S');
  });

  it('acepta códigos del alfabeto del backend', () => {
    expect(isValidTrackingCode('54LH3MJBGD6S')).toBe(true);
    expect(isValidTrackingCode('PZ8U98S2SUZE')).toBe(true);
  });

  it('rechaza longitud incorrecta o caracteres ambiguos', () => {
    expect(isValidTrackingCode('54LH3MJBGD6')).toBe(false);
    expect(isValidTrackingCode('54LH3MJBGD0S')).toBe(false);
    expect(isValidTrackingCode('I4LH3MJBGD6S')).toBe(false);
  });

  it('agrupa de 4 en 4 para leerlo en voz alta', () => {
    expect(groupTrackingCode('54LH3MJBGD6S')).toEqual(['54LH', '3MJB', 'GD6S']);
  });
});
