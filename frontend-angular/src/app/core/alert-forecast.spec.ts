import {describe, expect, it} from 'vitest';
import {forecastHighlights} from './alert-forecast';

describe('Síntesis del pronóstico de SENAMHI', () => {
  it('prioriza la costa y la sierra y mantiene sus rangos separados', () => {
    const summary = forecastHighlights('Se prevén acumulados de entre 10 y 40 mm/día en la costa norte, entre 5 y 15 mm/día en la costa centro, entre 8 y 30 mm/día en la sierra norte, y entre 10 y 25 mm/día en la sierra sur.');
    expect(summary).toEqual({
      highlights: [
        {value: '10 a 40 mm/día', label: 'Lluvia', place: 'la costa norte'},
        {value: '8 a 30 mm/día', label: 'Lluvia', place: 'la sierra norte'},
      ],
      additionalPlaces: 2,
    });
  });

  it('mantiene separadas las mediciones unidas por una conjunción', () => {
    const {highlights} = forecastHighlights('Entre 35 y 55 mm/día en la selva norte y entre 45 y 70 mm/día en la selva centro.');
    expect(highlights.map(figure => figure.place)).toEqual(['la selva norte', 'la selva centro']);
  });

  it('conserva temperatura mínima, unidades, decimales y lugares publicados', () => {
    expect(forecastHighlights('Temperaturas mínimas entre 22 °C y 28 °C en la costa norte.').highlights)
      .toEqual([{value: '22 a 28 °C', label: 'Temperatura mínima', place: 'la costa norte'}]);
    expect(forecastHighlights('Llovizna de 0.5 a 3 mm/día en Moquegua y Tacna.').highlights)
      .toEqual([{value: '0.5 a 3 mm/día', label: 'Lluvia', place: 'Moquegua y Tacna'}]);
  });

  it('conserva la aproximación o el umbral y exige una zona explícita', () => {
    expect(forecastHighlights('Vientos cercanos a los 32 km/h en la sierra sur.').highlights[0].value).toBe('Cerca de 32 km/h');
    expect(forecastHighlights('Vientos superiores a los 50 km/h en la costa.').highlights[0].value).toBe('Más de 50 km/h');
    expect(forecastHighlights('En la costa norte se esperan ráfagas cercanas a los 45 km/h.').highlights).toEqual([]);
  });
});
