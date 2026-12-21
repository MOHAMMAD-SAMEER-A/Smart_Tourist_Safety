import type {
  DestinationPreset,
  RiskBreakdown,
  SafetyZone,
} from '../types/safety';
import { checkGeoFence, findNearestEmergencyFacility } from './geoFence';

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export interface SafetyScoreInput {
  lat: number;
  lng: number;
  destination: DestinationPreset;
  effectiveZones: SafetyZone[];
  nightMode: boolean;
  offlineSimulated?: boolean;
}

/**
 * Computes a 0-100 Safety Score (higher = safer) with transparent sub-scores
 * for terrain/weather, crowd density, night-time risk, and emergency facility proximity,
 * plus any active geofence penalty.
 */
export function calculateSafetyScore(input: SafetyScoreInput): RiskBreakdown {
  const { lat, lng, destination, effectiveZones, nightMode, offlineSimulated = false } = input;
  const { factors, facilities } = destination;

  const activeZone = checkGeoFence(lat, lng, effectiveZones);
  const { facility, distanceKm } = findNearestEmergencyFacility({ lat, lng }, facilities);

  const terrainWeatherRisk = factors.terrainRisk * 0.55 + factors.weatherRisk * 0.45;
  const terrainWeatherScore = clamp(100 - terrainWeatherRisk);

  const crowdScore = clamp(100 - factors.crowdDensity * 0.85);

  const rawNightRisk = nightMode ? factors.nightRisk : factors.nightRisk * 0.25;
  const nightScore = clamp(100 - rawNightRisk);

  // Emergency facility proximity: <= 1km => ~98, 5km => ~75, 15km => ~35
  const dist = distanceKm ?? 10;
  const proximityScore = clamp(100 - Math.max(0, dist - 0.5) * 6.5, 15, 100);

  const weightedBase =
    terrainWeatherScore * 0.3 +
    crowdScore * 0.2 +
    nightScore * 0.22 +
    proximityScore * 0.28;

  const zonePenalty =
    activeZone?.severity === 'RESTRICTED'
      ? Math.max(38, activeZone.riskPenalty)
      : activeZone?.severity === 'CAUTION'
        ? Math.max(16, activeZone.riskPenalty)
        : 0;

  const offlinePenalty = offlineSimulated ? 6 : 0;
  const score = clamp(weightedBase - zonePenalty - offlinePenalty, 0, 100);

  let level: RiskBreakdown['level'] = 'SAFE';
  let advisory = `Clear corridor near ${destination.name}. Emergency services reachable in ~${
    distanceKm !== null ? `${distanceKm.toFixed(1)} km` : 'local range'
  }.`;

  if (score < 45 || activeZone?.severity === 'RESTRICTED') {
    level = 'CRITICAL';
    advisory = activeZone
      ? `Restricted zone alert: ${activeZone.name}. ${activeZone.advisory}`
      : `Elevated combined risk in ${destination.name}. Keep check-in timer active and move toward the nearest emergency post.`;
  } else if (score < 72 || activeZone?.severity === 'CAUTION') {
    level = 'CAUTION';
    advisory = activeZone
      ? `Caution advisory: ${activeZone.name}. ${activeZone.advisory}`
      : nightMode
        ? `Night-time advisory active in ${destination.name}. Prefer well-lit main corridors and active helplines.`
        : `Moderate terrain/crowd conditions in ${destination.name}. Monitor advisories closely.`;
  }

  return {
    score,
    level,
    terrainWeatherScore,
    crowdScore,
    nightScore,
    proximityScore,
    zonePenalty,
    activeZoneName: activeZone?.name ?? null,
    activeZoneSeverity: activeZone?.severity ?? null,
    nearestFacility: facility,
    nearestFacilityKm: distanceKm,
    advisory,
  };
}
