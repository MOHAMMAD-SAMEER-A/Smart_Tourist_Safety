import type { EmergencyFacility, LatLng, SafetyZone, ZoneSeverity } from '../types/safety';

/**
 * Ray-casting point-in-polygon check using [lat, lng] coordinates.
 */
export function pointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
  if (polygon.length < 3) return false;
  const [px, py] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i];
    const pj = polygon[j];
    if (!pi || !pj) continue;

    const [xi, yi] = pi;
    const [xj, yj] = pj;

    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Haversine great-circle distance in kilometers.
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const SEVERITY_RANK: Record<ZoneSeverity, number> = {
  RESTRICTED: 3,
  CAUTION: 2,
  SAFE: 1,
};

export function applyZoneOverrides(
  zones: SafetyZone[],
  overrides: Record<string, { active: boolean; severity: ZoneSeverity }>
): SafetyZone[] {
  return zones.map((zone) => {
    const override = overrides[zone.id];
    if (!override) return zone;
    const adjustedPenalty =
      override.severity === 'RESTRICTED'
        ? Math.max(zone.riskPenalty, 40)
        : override.severity === 'CAUTION'
          ? Math.max(18, Math.min(zone.riskPenalty, 28))
          : 0;
    return {
      ...zone,
      active: override.active,
      severity: override.severity,
      riskPenalty: adjustedPenalty,
    };
  });
}

/**
 * Evaluates active geofence zones containing (lat, lng).
 * Returns the highest-severity matching active zone, or null if outside all zones.
 */
export function checkGeoFence(lat: number, lng: number, zones: SafetyZone[]): SafetyZone | null {
  const point: [number, number] = [lat, lng];
  let matched: SafetyZone | null = null;

  for (const zone of zones) {
    if (!zone.active) continue;
    if (!pointInPolygon(point, zone.points)) continue;
    if (!matched || SEVERITY_RANK[zone.severity] > SEVERITY_RANK[matched.severity]) {
      matched = zone;
    }
  }

  return matched;
}

export function findNearestEmergencyFacility(
  pos: LatLng,
  facilities: EmergencyFacility[]
): { facility: EmergencyFacility | null; distanceKm: number | null } {
  if (facilities.length === 0) {
    return { facility: null, distanceKm: null };
  }

  let best = facilities[0] ?? null;
  let bestDist = best ? haversineKm(pos, best) : Infinity;

  for (let i = 1; i < facilities.length; i += 1) {
    const candidate = facilities[i];
    if (!candidate) continue;
    const d = haversineKm(pos, candidate);
    if (d < bestDist) {
      best = candidate;
      bestDist = d;
    }
  }

  return {
    facility: best,
    distanceKm: best ? Math.round(bestDist * 100) / 100 : null,
  };
}
