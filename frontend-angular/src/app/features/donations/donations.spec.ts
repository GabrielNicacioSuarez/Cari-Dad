import { TestBed } from '@angular/core/testing';
import { Donations } from './donations';
import { buildEmergencyQrPayload, haversineKm } from '../../shared/qr';

describe('Donaciones y emergencias', () => {
  const create = () => TestBed.runInInjectionContext(() => new Donations());
  it('solo identifica una referencia publicada y descarta entradas desconocidas', () => {
    const d = create();
    for (const [input, expected] of [['996-379-390', true], ['000000000', false], ['x996379390', false]] as const) {
      d.verifyInput.set(input);
      d.verifyAccount();
      expect(d.verificationResult()?.verified).toBe(expected);
    }
  });
  it('no redondea una compra de raciones por encima del presupuesto', () => {
    const d = create();
    d.impactAmount.set(10);
    expect(d.foodRations()).toBe(0);
    d.impactAmount.set(50);
    expect(d.foodRations()).toBe(4);
    expect(d.hygieneSummary()).toBe(1);
  });
  it('ordena los puntos piloto al activar ubicación', () => {
    const d = create();
    const point = d.dropoffs[2];
    d.dropoffCoords.set({lat:point.lat,lng:point.lng});
    d.dropoffGpsActive.set(true);
    expect(d.sortedDropoffs()[0].id).toBe(point.id);
    expect(haversineKm(point.lat,point.lng,point.lat,point.lng)).toBe(0);
  });
  it('el QR GPS solo codifica el enlace', () => {
    const data = {territoryLabel:'Prueba',fullName:'Ejemplo', mapsUrl:'https://maps.google.com/?q=0,0'};
    expect(buildEmergencyQrPayload({...data,qrMode:'gps'})).toBe(data.mapsUrl);
    expect(buildEmergencyQrPayload({...data,qrMode:'vcard'})).toContain('BEGIN:VCARD');
  });
});
