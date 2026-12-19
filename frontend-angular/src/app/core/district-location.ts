type Position = readonly [number, number];
type Ring = readonly Position[];
type Polygon = readonly Ring[];

export interface DistrictBoundary {
  ubigeo: string;
  district: string;
  province: string;
  department: string;
  bbox: readonly [number, number, number, number];
  polygons: readonly Polygon[];
}

// Allow for the simplification and rounding of the published reference boundaries.
const boundaryMarginMeters = 55;

export function districtAt(boundaries: readonly DistrictBoundary[], longitude: number, latitude: number, accuracy: number) {
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || !Number.isFinite(accuracy) || accuracy < 0) {
    return null;
  }
  let district: DistrictBoundary | null = null;
  for (const boundary of boundaries) {
    const [west, south, east, north] = boundary.bbox;
    if (longitude < west || longitude > east || latitude < south || latitude > north) continue;
    const containing = boundary.polygons.find(([exterior, ...holes]) =>
      insideRing(exterior, longitude, latitude) && !holes.some(hole => insideRing(hole, longitude, latitude))
    );
    if (!containing) continue;
    if (district || containing.some(ring => nearEdge(ring, longitude, latitude, accuracy + boundaryMarginMeters))) {
      return null;
    }
    district = boundary;
  }
  return district;
}

function insideRing(ring: Ring, longitude: number, latitude: number) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    if ((ay > latitude) !== (by > latitude) && longitude < ax + (bx - ax) * (latitude - ay) / (by - ay)) {
      inside = !inside;
    }
  }
  return inside;
}

function nearEdge(ring: Ring, longitude: number, latitude: number, distance: number) {
  const metersPerLongitude = 111_320 * Math.cos(latitude * Math.PI / 180);
  const metersPerLatitude = 110_574;
  const maxSquared = distance * distance;
  for (let i = 1; i < ring.length; i++) {
    const x = (ring[i - 1][0] - longitude) * metersPerLongitude;
    const y = (ring[i - 1][1] - latitude) * metersPerLatitude;
    const dx = (ring[i][0] - ring[i - 1][0]) * metersPerLongitude;
    const dy = (ring[i][1] - ring[i - 1][1]) * metersPerLatitude;
    const lengthSquared = dx * dx + dy * dy;
    const portion = lengthSquared ? Math.max(0, Math.min(1, -(x * dx + y * dy) / lengthSquared)) : 0;
    if ((x + portion * dx) ** 2 + (y + portion * dy) ** 2 <= maxSquared) return true;
  }
  return false;
}
