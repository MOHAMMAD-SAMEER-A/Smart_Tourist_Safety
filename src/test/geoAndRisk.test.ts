import { describe, it, expect } from 'vitest';
import {
  pointInPolygon,
  checkGeoFence,
  applyZoneOverrides,
  haversineKm,
} from '../lib/geoFence';
import { calculateSafetyScore } from '../lib/riskEngine';
import { DESTINATION_MAP } from '../data/destinations';

describe('Geofencing & Risk Scoring Engine', () => {
  it('detects inside vs outside points accurately using ray-casting', () => {
    const square: [number, number][] = [
      [10, 70],
      [12, 70],
      [12, 72],
      [10, 72],
    ];
    expect(pointInPolygon([11, 71], square)).toBe(true);
    expect(pointInPolygon([13, 71], square)).toBe(false);
  });

  it('calculates realistic Haversine distances in km', () => {
    const madurai = DESTINATION_MAP.madurai.center;
    const ooty = DESTINATION_MAP.ooty.center;
    const dist = haversineKm(madurai, ooty);
    expect(dist).toBeGreaterThan(210);
    expect(dist).toBeLessThan(260);
  });

  it('reduces safety score sharply inside a Restricted zone and recovers when toggled off', () => {
    const dest = DESTINATION_MAP.madurai;
    const restricted = dest.zones.find((z) => z.severity === 'RESTRICTED')!;
    const centerLat = restricted.points.reduce((s, p) => s + p[0], 0) / restricted.points.length;
    const centerLng = restricted.points.reduce((s, p) => s + p[1], 0) / restricted.points.length;

    expect(checkGeoFence(centerLat, centerLng, dest.zones)?.severity).toBe('RESTRICTED');

    const activeScore = calculateSafetyScore({
      lat: centerLat,
      lng: centerLng,
      destination: dest,
      effectiveZones: dest.zones,
      nightMode: false,
    });

    const disabledZones = applyZoneOverrides(dest.zones, {
      [restricted.id]: { active: false, severity: 'RESTRICTED' },
    });

    const recoveredScore = calculateSafetyScore({
      lat: centerLat,
      lng: centerLng,
      destination: dest,
      effectiveZones: disabledZones,
      nightMode: false,
    });

    expect(activeScore.level).toBe('CRITICAL');
    expect(activeScore.zonePenalty).toBeGreaterThan(30);
    expect(recoveredScore.score).toBeGreaterThan(activeScore.score);
    expect(recoveredScore.activeZoneName).toBeNull();
  });

  it('applies night-time risk factor penalty properly', () => {
    const dest = DESTINATION_MAP.manali;
    const dayScore = calculateSafetyScore({
      lat: dest.center.lat,
      lng: dest.center.lng,
      destination: dest,
      effectiveZones: dest.zones,
      nightMode: false,
    });
    const nightScore = calculateSafetyScore({
      lat: dest.center.lat,
      lng: dest.center.lng,
      destination: dest,
      effectiveZones: dest.zones,
      nightMode: true,
    });

    expect(nightScore.nightScore).toBeLessThan(dayScore.nightScore);
    expect(nightScore.score).toBeLessThan(dayScore.score);
  });
});
