import { DESTINATION_MAP, DESTINATION_PRESETS } from '../../data/destinations';
import { appendBlock, createGenesisBlock, generateDID } from '../blockchain/ledger';
import { createIncidentRef } from '../../lib/ids';
import type {
  DestinationId,
  DigitalIDBlock,
  PersistedSafetyState,
  SOSIncident,
  TouristProfile,
} from '../../types/safety';

export const STATE_STORAGE_KEY = 'kavach_safety_state_v2';
export const BROADCAST_CHANNEL_NAME = 'kavach_safety_sync_v2';

export function createSeedState(
  initialDestination: DestinationId = 'madurai',
  now = Date.now()
): PersistedSafetyState {
  const dest = DESTINATION_MAP[initialDestination];

  const primaryTourist: TouristProfile = {
    id: 'tourist-primary',
    name: 'Priya Sharma',
    nationality: 'Indian',
    passportLast4: '4829',
    bloodGroup: 'O+',
    emergencyContactName: 'Arjun Sharma',
    emergencyContactPhone: '+91 98401 00000',
    did: generateDID(initialDestination, 'tourist-primary', '2026'),
    validUntil: '2026-12-31',
    destinationId: initialDestination,
    lat: dest.center.lat,
    lng: dest.center.lng,
    alt: dest.altitudeMeters,
    battery: 88,
    status: 'OK',
    offlineSimulated: false,
    locationSource: 'SIMULATED',
    nightMode: dest.defaultNightMode,
    checkInIntervalMinutes: 30,
    checkInDeadline: null,
    checkInActive: false,
    deviceLogs: [
      {
        id: 'log-init-1',
        time: '09:15',
        message: `Digital Tourist ID verified for ${dest.name} (${dest.countryCode}).`,
        tone: 'success',
      },
      {
        id: 'log-init-2',
        time: '09:16',
        message: 'Tamper-evident SHA-256 ledger handshake synced.',
        tone: 'info',
      },
    ],
  };

  let chain: DigitalIDBlock[] = [createGenesisBlock(now - 1000 * 60 * 180)];
  chain = appendBlock(
    chain,
    {
      event: 'ID_ISSUED',
      summary: `Digital ID issued for ${primaryTourist.name} (${dest.name})`,
      touristId: primaryTourist.id,
      touristName: primaryTourist.name,
      did: primaryTourist.did,
      destinationId: dest.id,
    },
    now - 1000 * 60 * 165
  );

  const incidents: SOSIncident[] = [];

  for (const preset of DESTINATION_PRESETS) {
    preset.seedIncidents.forEach((seed, idx) => {
      const createdAt = now - seed.minutesAgo * 60 * 1000;
      const incidentId = `seed-${preset.id}-${idx}`;
      const blockIndex = chain.length;
      const incident: SOSIncident = {
        id: incidentId,
        referenceCode: createIncidentRef(preset.countryCode, createdAt + idx * 17),
        touristId: `seed-tourist-${preset.id}-${idx}`,
        touristName: seed.touristName,
        touristDid: generateDID(preset.id, `${preset.id}-${idx}`, 'seed'),
        destinationId: preset.id,
        source: seed.category,
        title: seed.title,
        severity: seed.severity,
        status: seed.status,
        lat: seed.lat,
        lng: seed.lng,
        alt: preset.altitudeMeters,
        battery: Math.max(22, 84 - idx * 19),
        createdAt,
        acknowledgedAt: seed.acknowledgedMinutesAgo
          ? now - seed.acknowledgedMinutesAgo * 60 * 1000
          : undefined,
        dispatchedAt: seed.dispatchedMinutesAgo
          ? now - seed.dispatchedMinutesAgo * 60 * 1000
          : undefined,
        resolvedAt: seed.resolvedMinutesAgo
          ? now - seed.resolvedMinutesAgo * 60 * 1000
          : undefined,
        blockIndex,
      };
      incidents.push(incident);

      chain = appendBlock(
        chain,
        {
          event: seed.category === 'OFFLINE_SMS' ? 'OFFLINE_SMS_DECODED' : 'SOS_TRIGGERED',
          summary: `${preset.name}: ${seed.title}`,
          touristName: seed.touristName,
          destinationId: preset.id,
          incidentId,
          status: seed.status,
          coords: { lat: seed.lat, lng: seed.lng },
        },
        createdAt
      );
    });
  }

  incidents.sort((a, b) => b.createdAt - a.createdAt);

  return {
    version: 2,
    destinationId: initialDestination,
    tourists: [primaryTourist],
    selectedTouristId: primaryTourist.id,
    incidents,
    blockchain: chain,
    zoneOverrides: {},
    tamperedBlockIndex: null,
    language: 'en',
    nightFactorEnabled: false,
    viewMode: 'split',
    splitShowMap: true,
  };
}
