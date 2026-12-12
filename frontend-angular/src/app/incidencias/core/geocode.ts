export interface PlaceResult {
  label: string;
  latitude: number;
  longitude: number;
}

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
}

/** Búsqueda de direcciones con Nominatim (OpenStreetMap), sesgada hacia La Libertad. */
export function buildSearchUrl(query: string): string {
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: '5',
    countrycodes: 'pe',
    'accept-language': 'es',
    viewbox: '-79.6,-7.4,-77.0,-8.9',
    q: query.trim(),
  });
  return `https://nominatim.openstreetmap.org/search?${params.toString()}`;
}

export function parsePlaces(items: unknown): PlaceResult[] {
  if (!Array.isArray(items)) return [];
  return (items as NominatimItem[])
    .map((item) => ({
      label: String(item.display_name ?? '').split(',').slice(0, 4).join(',').trim(),
      latitude: Number(item.lat),
      longitude: Number(item.lon),
    }))
    .filter((p) => p.label && Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const response = await fetch(buildSearchUrl(query), { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Búsqueda falló (${response.status})`);
  return parsePlaces(await response.json());
}
