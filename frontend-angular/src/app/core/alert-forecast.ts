interface ForecastHighlight {
  value: string;
  label: string;
  place: string;
}

const quantity = String.raw`-?\d+(?:[.,]\d+)?`;
const unit = String.raw`(?:°\s*C|mm\/día|km\/h)`;
// Keep only figures with a range or qualifier and an explicit place in the same phrase.
const measurement = new RegExp(
  String.raw`(?:(?<min>${quantity})\s*(?:${unit}\s*)?(?:a|y)\s*|(?<qualifier>cercan[oa]s? a|superiores? a|inferiores? a|hasta)\s+(?:los\s+)?)`
    + String.raw`(?<max>${quantity})\s*(?<unit>${unit})\s+en\s+(?<place>[^,.;!?]+?)`
    + String.raw`(?=[,.;!?]|\s+y\s+(?:entre\b|valores\b|registros\b|se\s+prev[ée]|-?\d)|$)`,
  'giu'
);

export function forecastHighlights(text: string): {highlights: ForecastHighlight[]; additionalPlaces: number} {
  const byPlace = new Map<string, ForecastHighlight>();
  for (const match of text.matchAll(measurement)) {
    const fields = match.groups!;
    const place = fields['place'].trim();
    const key = place.toLocaleLowerCase('es');
    if (place.length > 72 || byPlace.has(key)) continue;

    const symbol = fields['unit'].replace(/^°\s*C$/i, '°C');
    const qualifier = fields['qualifier']?.toLowerCase() ?? '';
    const prefix = qualifier.startsWith('cercan') ? 'Cerca de ' :
      qualifier.startsWith('superior') ? 'Más de ' :
      qualifier.startsWith('inferior') ? 'Menos de ' : 'Hasta ';
    const number = fields['min'] ? fields['min'] + ' a ' + fields['max'] : prefix + fields['max'];
    const label = symbol === '°C' ? (
      /temperaturas?\s+máximas?/i.test(text) ? 'Temperatura máxima' :
      /temperaturas?\s+mínimas?/i.test(text) ? 'Temperatura mínima' : 'Temperatura'
    ) : symbol.toLowerCase() === 'mm/día' ? 'Lluvia' : 'Viento';
    byPlace.set(key, {value: number + ' ' + symbol, label, place});
  }

  const figures = [...byPlace.values()];
  if (figures.length <= 2) return {highlights: figures, additionalPlaces: 0};
  const [first, ...rest] = figures;
  const region = geography(first.place);
  const otherRegion = region && rest.find(figure => {
    const group = geography(figure.place);
    return group && group !== region;
  });
  return {highlights: [first, otherRegion || rest[0]], additionalPlaces: figures.length - 2};
}

function geography(place: string) {
  return /\b(costa|sierra|selva)\b/i.exec(place)?.[1].toLowerCase();
}
