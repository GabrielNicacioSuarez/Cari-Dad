import { buildSearchUrl, parsePlaces } from './geocode';

describe('geocode', () => {
  it('limita la búsqueda a Perú y la sesga hacia La Libertad', () => {
    const url = buildSearchUrl('  Av. España 1000 ');
    expect(url).toContain('countrycodes=pe');
    expect(url).toContain('viewbox=');
    expect(url).toContain('q=Av.+Espa%C3%B1a+1000');
  });

  it('convierte resultados y descarta los inválidos', () => {
    const places = parsePlaces([
      { display_name: 'Plaza de Armas, Trujillo, La Libertad, Perú', lat: '-8.1116', lon: '-79.0287' },
      { display_name: 'Sin coordenadas', lat: 'x', lon: 'y' },
    ]);
    expect(places).toHaveLength(1);
    expect(places[0].latitude).toBeCloseTo(-8.1116);
  });

  it('tolera respuestas que no son una lista', () => {
    expect(parsePlaces({ error: 'x' })).toEqual([]);
  });
});
