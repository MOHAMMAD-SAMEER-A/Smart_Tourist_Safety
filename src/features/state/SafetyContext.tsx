import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { SafetyContext, type SafetyContextValue } from './safetyStore';
import { DESTINATION_MAP } from '../../data/destinations';
import {
  appendBlock,
  generateDID,
  tamperBlockForDemo,
  verifyChainIntegrity,
} from '../blockchain/ledger';
import { packSMS, unpackSMS } from '../offline/smsPacker';
import { applyZoneOverrides, checkGeoFence } from '../../lib/geoFence';
import { formatShortTime } from '../../lib/format';
import { createId, createIncidentRef } from '../../lib/ids';
import { calculateSafetyScore } from '../../lib/riskEngine';
import type {
  AppViewMode,
  DestinationId,
  IncidentSource,
  IncidentStatus,
  LanguageCode,
  PersistedSafetyState,
  SOSIncident,
  SafetyZone,
  TouristProfile,
  ZoneSeverity,
} from '../../types/safety';
import { BroadcastEnvelopeSchema, PersistedSafetyStateSchema } from './schemas';
import {
  BROADCAST_CHANNEL_NAME,
  STATE_STORAGE_KEY,
  createSeedState,
} from './seed';

type Action =
  | { type: 'HYDRATE'; payload: PersistedSafetyState }
  | { type: 'SET_VIEW_MODE'; mode: AppViewMode }
  | { type: 'SET_SPLIT_SHOW_MAP'; show: boolean }
  | { type: 'SET_LANGUAGE'; language: LanguageCode }
  | { type: 'SET_NIGHT_FACTOR'; enabled: boolean }
  | { type: 'SELECT_DESTINATION'; destinationId: DestinationId; now: number }
  | {
      type: 'MOVE_TOURIST';
      lat: number;
      lng: number;
      source: 'SIMULATED' | 'GPS';
      logBlock: boolean;
      now: number;
    }
  | { type: 'TOGGLE_OFFLINE_SIM'; now: number }
  | { type: 'START_CHECKIN'; minutes: number; now: number }
  | { type: 'COMPLETE_CHECKIN'; now: number }
  | { type: 'TRIGGER_CHECKIN_OVERDUE'; now: number }
  | {
      type: 'TRIGGER_SOS';
      source: IncidentSource;
      title: string;
      severity: 'CAUTION' | 'CRITICAL';
      now: number;
      smsPayload?: string;
    }
  | {
      type: 'UPDATE_INCIDENT_STATUS';
      incidentId: string;
      status: IncidentStatus;
      now: number;
    }
  | { type: 'TOGGLE_ZONE'; zoneId: string }
  | { type: 'SET_ZONE_SEVERITY'; zoneId: string; severity: ZoneSeverity }
  | { type: 'RESET_ZONES' }
  | { type: 'DECODE_SMS'; packedStr: string; now: number }
  | { type: 'TAMPER_CHAIN'; blockIndex: number }
  | { type: 'RESTORE_CHAIN' }
  | { type: 'RESET_DEMO'; now: number };

function addDeviceLog(
  tourist: TouristProfile,
  message: string,
  tone: 'info' | 'warning' | 'danger' | 'success',
  now: number
) {
  return [
    {
      id: createId('log'),
      time: formatShortTime(now),
      message,
      tone,
    },
    ...tourist.deviceLogs.slice(0, 29),
  ];
}

function resolvePrimaryTourist(state: PersistedSafetyState): TouristProfile {
  return (
    state.tourists.find((t) => t.id === state.selectedTouristId) ??
    state.tourists[0]!
  );
}

function ensureIncidentForZone(
  state: PersistedSafetyState,
  tourist: TouristProfile,
  zone: SafetyZone,
  now: number
): { incidents: SOSIncident[]; blockchain: PersistedSafetyState['blockchain'] } {
  const dest = DESTINATION_MAP[state.destinationId];
  const alreadyOpen = state.incidents.some(
    (inc) =>
      inc.touristId === tourist.id &&
      inc.destinationId === state.destinationId &&
      inc.source === 'GEOFENCE_BREACH' &&
      inc.status !== 'RESOLVED' &&
      inc.title.includes(zone.name)
  );
  if (alreadyOpen) {
    return { incidents: state.incidents, blockchain: state.blockchain };
  }

  const incidentId = createId('inc');
  const nextChain = appendBlock(
    state.blockchain,
    {
      event: 'SOS_TRIGGERED',
      summary: `Geofence breach: ${zone.name}`,
      touristId: tourist.id,
      touristName: tourist.name,
      did: tourist.did,
      destinationId: dest.id,
      incidentId,
      zone: zone.name,
      coords: { lat: tourist.lat, lng: tourist.lng },
    },
    now
  );

  const incident: SOSIncident = {
    id: incidentId,
    referenceCode: createIncidentRef(dest.countryCode, now),
    touristId: tourist.id,
    touristName: tourist.name,
    touristDid: tourist.did,
    destinationId: dest.id,
    source: 'GEOFENCE_BREACH',
    title: `Geofence Breach: ${zone.name}`,
    severity: zone.severity === 'RESTRICTED' ? 'CRITICAL' : 'CAUTION',
    status: 'OPEN',
    lat: tourist.lat,
    lng: tourist.lng,
    alt: tourist.alt,
    battery: tourist.battery,
    createdAt: now,
    blockIndex: nextChain.length - 1,
  };

  return {
    incidents: [incident, ...state.incidents],
    blockchain: nextChain,
  };
}

function safetyReducer(state: PersistedSafetyState, action: Action): PersistedSafetyState {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload;

    case 'SET_VIEW_MODE':
      return { ...state, viewMode: action.mode };

    case 'SET_SPLIT_SHOW_MAP':
      return { ...state, splitShowMap: action.show };

    case 'SET_LANGUAGE':
      return { ...state, language: action.language };

    case 'SET_NIGHT_FACTOR':
      return { ...state, nightFactorEnabled: action.enabled };

    case 'SELECT_DESTINATION': {
      const dest = DESTINATION_MAP[action.destinationId];
      const tourist = resolvePrimaryTourist(state);
      const nextDid = generateDID(dest.id, tourist.id, '2026');
      const updatedTourist: TouristProfile = {
        ...tourist,
        destinationId: dest.id,
        did: nextDid,
        lat: dest.center.lat,
        lng: dest.center.lng,
        alt: dest.altitudeMeters,
        status: 'OK',
        locationSource: 'SIMULATED',
        deviceLogs: addDeviceLog(
          tourist,
          `Switched region to ${dest.name} (${dest.country}). Emergency helpline: ${dest.emergencyContacts[0]?.number ?? '112'}.`,
          'info',
          action.now
        ),
      };

      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'DESTINATION_SWITCH',
              summary: `Region switched to ${dest.name} (${dest.country})`,
              touristId: updatedTourist.id,
              touristName: updatedTourist.name,
              did: nextDid,
              destinationId: dest.id,
              coords: { lat: dest.center.lat, lng: dest.center.lng },
            },
            action.now
          );

      return {
        ...state,
        destinationId: dest.id,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
        blockchain: nextChain,
      };
    }

    case 'MOVE_TOURIST': {
      const dest = DESTINATION_MAP[state.destinationId];
      const effectiveZones = applyZoneOverrides(dest.zones, state.zoneOverrides);
      const tourist = resolvePrimaryTourist(state);
      const zone = checkGeoFence(action.lat, action.lng, effectiveZones);

      const hasOpenManual = state.incidents.some(
        (inc) =>
          inc.touristId === tourist.id &&
          inc.destinationId === state.destinationId &&
          inc.status !== 'RESOLVED' &&
          inc.source !== 'GEOFENCE_BREACH'
      );

      let nextStatus: TouristProfile['status'] = hasOpenManual ? 'SOS' : 'OK';
      if (zone?.severity === 'RESTRICTED') nextStatus = 'SOS';
      else if (zone?.severity === 'CAUTION' && nextStatus !== 'SOS') nextStatus = 'WRN';

      const movedTourist: TouristProfile = {
        ...tourist,
        lat: action.lat,
        lng: action.lng,
        locationSource: action.source,
        status: nextStatus,
        deviceLogs: addDeviceLog(
          tourist,
          zone
            ? `Entered ${zone.severity} zone: ${zone.name}`
            : `Location updated (${action.source === 'GPS' ? 'Device GPS' : 'Demo'}): ${action.lat.toFixed(4)}, ${action.lng.toFixed(4)}`,
          zone?.severity === 'RESTRICTED'
            ? 'danger'
            : zone?.severity === 'CAUTION'
              ? 'warning'
              : 'info',
          action.now
        ),
      };

      let nextIncidents = state.incidents;
      let nextChain = state.blockchain;

      if (zone?.severity === 'RESTRICTED' && state.tamperedBlockIndex === null) {
        const breached = ensureIncidentForZone(state, movedTourist, zone, action.now);
        nextIncidents = breached.incidents;
        nextChain = breached.blockchain;
      } else if (action.logBlock && state.tamperedBlockIndex === null) {
        nextChain = appendBlock(
          state.blockchain,
          {
            event: 'CHECKPOINT_CROSS',
            summary: zone
              ? `Checkpoint logged inside ${zone.name}`
              : `Position logged in ${dest.name}`,
            touristId: movedTourist.id,
            touristName: movedTourist.name,
            destinationId: dest.id,
            zone: zone?.name ?? 'Open Corridor',
            coords: { lat: action.lat, lng: action.lng },
          },
          action.now
        );
      }

      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === movedTourist.id ? movedTourist : t)),
        incidents: nextIncidents,
        blockchain: nextChain,
      };
    }

    case 'TOGGLE_OFFLINE_SIM': {
      const tourist = resolvePrimaryTourist(state);
      const nextOffline = !tourist.offlineSimulated;
      const updatedTourist: TouristProfile = {
        ...tourist,
        offlineSimulated: nextOffline,
        deviceLogs: addDeviceLog(
          tourist,
          nextOffline
            ? 'Simulated dead-zone enabled — SMS compression packer armed.'
            : 'Signal restored — synced cached Digital ID with ledger.',
          nextOffline ? 'warning' : 'success',
          action.now
        ),
      };
      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
      };
    }

    case 'START_CHECKIN': {
      const tourist = resolvePrimaryTourist(state);
      const deadline = action.now + action.minutes * 60 * 1000;
      const updatedTourist: TouristProfile = {
        ...tourist,
        checkInIntervalMinutes: action.minutes,
        checkInDeadline: deadline,
        checkInActive: true,
        deviceLogs: addDeviceLog(
          tourist,
          `Dead-man check-in armed for ${action.minutes}m window.`,
          'info',
          action.now
        ),
      };
      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
      };
    }

    case 'COMPLETE_CHECKIN': {
      const dest = DESTINATION_MAP[state.destinationId];
      const tourist = resolvePrimaryTourist(state);
      const nextDeadline = tourist.checkInActive
        ? action.now + tourist.checkInIntervalMinutes * 60 * 1000
        : null;
      const updatedTourist: TouristProfile = {
        ...tourist,
        checkInDeadline: nextDeadline,
        deviceLogs: addDeviceLog(
          tourist,
          `Confirmed safe check-in in ${dest.name}. Block appended to audit ledger.`,
          'success',
          action.now
        ),
      };
      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'CHECK_IN',
              summary: `Verified safe check-in by ${tourist.name} (${dest.name})`,
              touristId: tourist.id,
              touristName: tourist.name,
              did: tourist.did,
              destinationId: dest.id,
              coords: { lat: tourist.lat, lng: tourist.lng },
            },
            action.now
          );
      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
        blockchain: nextChain,
      };
    }

    case 'TRIGGER_CHECKIN_OVERDUE': {
      const dest = DESTINATION_MAP[state.destinationId];
      const tourist = resolvePrimaryTourist(state);
      const incidentId = createId('inc');
      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'CHECKIN_OVERDUE',
              summary: `Missed check-in escalation for ${tourist.name} (${dest.name})`,
              touristId: tourist.id,
              touristName: tourist.name,
              did: tourist.did,
              destinationId: dest.id,
              incidentId,
              coords: { lat: tourist.lat, lng: tourist.lng },
            },
            action.now
          );
      const incident: SOSIncident = {
        id: incidentId,
        referenceCode: createIncidentRef(dest.countryCode, action.now),
        touristId: tourist.id,
        touristName: tourist.name,
        touristDid: tourist.did,
        destinationId: dest.id,
        source: 'CHECKIN_OVERDUE',
        title: `Missed Check-In Timer Escalation (${tourist.checkInIntervalMinutes}m window)`,
        severity: 'CRITICAL',
        status: 'OPEN',
        lat: tourist.lat,
        lng: tourist.lng,
        alt: tourist.alt,
        battery: tourist.battery,
        createdAt: action.now,
        blockIndex: nextChain.length - 1,
      };
      const updatedTourist: TouristProfile = {
        ...tourist,
        status: 'SOS',
        checkInActive: false,
        checkInDeadline: null,
        deviceLogs: addDeviceLog(
          tourist,
          'Check-in timer expired — auto-escalated overdue alert to Command Center.',
          'danger',
          action.now
        ),
      };
      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
        incidents: [incident, ...state.incidents],
        blockchain: nextChain,
      };
    }

    case 'TRIGGER_SOS': {
      const dest = DESTINATION_MAP[state.destinationId];
      const tourist = resolvePrimaryTourist(state);
      const incidentId = createId('inc');
      const packed =
        action.smsPayload ??
        packSMS({
          status: 'SOS',
          lat: tourist.lat,
          lng: tourist.lng,
          alt: tourist.alt,
          battery: tourist.battery,
        });

      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'SOS_TRIGGERED',
              summary: `${action.title} (${dest.name})`,
              touristId: tourist.id,
              touristName: tourist.name,
              did: tourist.did,
              destinationId: dest.id,
              incidentId,
              status: 'OPEN',
              coords: { lat: tourist.lat, lng: tourist.lng },
              packedSms: packed,
            },
            action.now
          );

      const incident: SOSIncident = {
        id: incidentId,
        referenceCode: createIncidentRef(dest.countryCode, action.now),
        touristId: tourist.id,
        touristName: tourist.name,
        touristDid: tourist.did,
        destinationId: dest.id,
        source: action.source,
        title: action.title,
        severity: action.severity,
        status: 'OPEN',
        lat: tourist.lat,
        lng: tourist.lng,
        alt: tourist.alt,
        battery: tourist.battery,
        createdAt: action.now,
        smsPayload: packed,
        blockIndex: nextChain.length - 1,
      };

      const updatedTourist: TouristProfile = {
        ...tourist,
        status: 'SOS',
        deviceLogs: addDeviceLog(
          tourist,
          `SOS dispatched (${incident.referenceCode}) · SMS pack: ${packed}`,
          'danger',
          action.now
        ),
      };

      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
        incidents: [incident, ...state.incidents],
        blockchain: nextChain,
      };
    }

    case 'UPDATE_INCIDENT_STATUS': {
      const target = state.incidents.find((i) => i.id === action.incidentId);
      if (!target || target.status === action.status) return state;

      const updatedIncidents = state.incidents.map((inc) => {
        if (inc.id !== action.incidentId) return inc;
        return {
          ...inc,
          status: action.status,
          acknowledgedAt:
            action.status === 'ACKNOWLEDGED' || action.status === 'DISPATCHED' || action.status === 'RESOLVED'
              ? inc.acknowledgedAt ?? action.now
              : inc.acknowledgedAt,
          dispatchedAt:
            action.status === 'DISPATCHED' || action.status === 'RESOLVED'
              ? inc.dispatchedAt ?? action.now
              : inc.dispatchedAt,
          resolvedAt: action.status === 'RESOLVED' ? action.now : inc.resolvedAt,
        };
      });

      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'INCIDENT_STATUS',
              summary: `Incident ${target.referenceCode} → ${action.status}`,
              touristId: target.touristId,
              touristName: target.touristName,
              destinationId: target.destinationId,
              incidentId: target.id,
              status: action.status,
            },
            action.now
          );

      // Purely check remaining open incidents from `updatedIncidents` (never stale closure)
      const stillOpenForTourist = updatedIncidents.some(
        (inc) => inc.touristId === target.touristId && inc.status !== 'RESOLVED'
      );

      const updatedTourists = state.tourists.map((t) => {
        if (t.id !== target.touristId) return t;
        const nextStatus: TouristProfile['status'] = stillOpenForTourist ? t.status : 'OK';
        return {
          ...t,
          status: nextStatus,
          deviceLogs: addDeviceLog(
            t,
            `Command Center updated ${target.referenceCode} → ${action.status}.`,
            action.status === 'RESOLVED' ? 'success' : 'info',
            action.now
          ),
        };
      });

      return {
        ...state,
        incidents: updatedIncidents,
        tourists: updatedTourists,
        blockchain: nextChain,
      };
    }

    case 'TOGGLE_ZONE': {
      const dest = DESTINATION_MAP[state.destinationId];
      const baseZone = dest.zones.find((z) => z.id === action.zoneId);
      if (!baseZone) return state;
      const current = state.zoneOverrides[action.zoneId] ?? {
        active: baseZone.active,
        severity: baseZone.severity,
      };
      return {
        ...state,
        zoneOverrides: {
          ...state.zoneOverrides,
          [action.zoneId]: { ...current, active: !current.active },
        },
      };
    }

    case 'SET_ZONE_SEVERITY': {
      const dest = DESTINATION_MAP[state.destinationId];
      const baseZone = dest.zones.find((z) => z.id === action.zoneId);
      if (!baseZone) return state;
      const current = state.zoneOverrides[action.zoneId] ?? {
        active: baseZone.active,
        severity: baseZone.severity,
      };
      return {
        ...state,
        zoneOverrides: {
          ...state.zoneOverrides,
          [action.zoneId]: { ...current, severity: action.severity },
        },
      };
    }

    case 'RESET_ZONES':
      return { ...state, zoneOverrides: {} };

    case 'DECODE_SMS': {
      const decoded = unpackSMS(action.packedStr);
      if (!decoded) return state;
      const dest = DESTINATION_MAP[state.destinationId];
      const tourist = resolvePrimaryTourist(state);
      const incidentId = decoded.status === 'SOS' ? createId('inc') : undefined;

      const nextChain = state.tamperedBlockIndex !== null
        ? state.blockchain
        : appendBlock(
            state.blockchain,
            {
              event: 'OFFLINE_SMS_DECODED',
              summary: `Decoded SMS telemetry (${decoded.status}) for ${tourist.name}`,
              touristId: tourist.id,
              touristName: tourist.name,
              destinationId: dest.id,
              incidentId,
              packedSms: action.packedStr.trim().toUpperCase(),
              coords: { lat: decoded.lat, lng: decoded.lng },
            },
            action.now
          );

      const nextIncidents =
        decoded.status === 'SOS' && incidentId
          ? [
              {
                id: incidentId,
                referenceCode: createIncidentRef(dest.countryCode, action.now),
                touristId: tourist.id,
                touristName: tourist.name,
                touristDid: tourist.did,
                destinationId: dest.id,
                source: 'OFFLINE_SMS' as const,
                title: 'Offline SMS Distress Packet Decoded',
                severity: 'CRITICAL' as const,
                status: 'OPEN' as const,
                lat: decoded.lat,
                lng: decoded.lng,
                alt: decoded.alt,
                battery: decoded.battery,
                createdAt: action.now,
                smsPayload: action.packedStr.trim().toUpperCase(),
                blockIndex: nextChain.length - 1,
              },
              ...state.incidents,
            ]
          : state.incidents;

      const updatedTourist: TouristProfile = {
        ...tourist,
        lat: decoded.lat,
        lng: decoded.lng,
        alt: decoded.alt,
        battery: decoded.battery,
        status: decoded.status,
        offlineSimulated: true,
        deviceLogs: addDeviceLog(
          tourist,
          `Offline SMS packet decoded: ${action.packedStr.trim().toUpperCase()}`,
          decoded.status === 'SOS' ? 'danger' : 'info',
          action.now
        ),
      };

      return {
        ...state,
        tourists: state.tourists.map((t) => (t.id === updatedTourist.id ? updatedTourist : t)),
        incidents: nextIncidents,
        blockchain: nextChain,
      };
    }

    case 'TAMPER_CHAIN': {
      if (state.blockchain.length === 0) return state;
      const safeIdx = Math.min(Math.max(0, action.blockIndex), state.blockchain.length - 1);
      return {
        ...state,
        blockchain: tamperBlockForDemo(state.blockchain, safeIdx),
        tamperedBlockIndex: safeIdx,
      };
    }

    case 'RESTORE_CHAIN': {
      if (state.tamperedBlockIndex === null) return state;
      return {
        ...state,
        blockchain: state.blockchain.map((b) =>
          b.index === state.tamperedBlockIndex
            ? {
                ...b,
                payload: {
                  ...b.payload,
                  summary: b.payload.summary.replace(' [TAMPERED_PAYLOAD]', ''),
                },
              }
            : b
        ),
        tamperedBlockIndex: null,
      };
    }

    case 'RESET_DEMO':
      return createSeedState(state.destinationId, action.now);

    default:
      return state;
  }
}

function loadInitialState(): PersistedSafetyState {
  if (typeof window === 'undefined') return createSeedState('madurai');
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return createSeedState('madurai');
    const parsed = PersistedSafetyStateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Corrupted storage falls back cleanly to seed preset
  }
  return createSeedState('madurai');
}

export function SafetyProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(safetyReducer, undefined, loadInitialState);
  const senderIdRef = useRef(createId('tab'));
  const channelRef = useRef<BroadcastChannel | null>(null);
  const isRemoteUpdateRef = useRef(false);

  // Set up BroadcastChannel for real-time cross-tab sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent) => {
      const parsed = BroadcastEnvelopeSchema.safeParse(event.data);
      if (!parsed.success) return;
      if (parsed.data.senderId === senderIdRef.current) return;
      isRemoteUpdateRef.current = true;
      dispatch({ type: 'HYDRATE', payload: parsed.data.state });
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  // Persist to localStorage & broadcast local updates across tabs
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors in restricted browsing modes
      }
    }

    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    if (channelRef.current) {
      channelRef.current.postMessage({
        senderId: senderIdRef.current,
        updatedAt: Date.now(),
        state,
      });
    }
  }, [state]);

  // Monitor check-in dead-man timer
  useEffect(() => {
    const activeTourist =
      state.tourists.find((t) => t.id === state.selectedTouristId) ?? state.tourists[0];
    if (!activeTourist?.checkInActive || !activeTourist.checkInDeadline) return;

    const timer = window.setInterval(() => {
      if (activeTourist.checkInDeadline && Date.now() >= activeTourist.checkInDeadline) {
        dispatch({ type: 'TRIGGER_CHECKIN_OVERDUE', now: Date.now() });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [state.tourists, state.selectedTouristId]);

  const destination = DESTINATION_MAP[state.destinationId];
  const tourist = resolvePrimaryTourist(state);

  const effectiveZones = useMemo(
    () => applyZoneOverrides(destination.zones, state.zoneOverrides),
    [destination.zones, state.zoneOverrides]
  );

  const riskBreakdown = useMemo(
    () =>
      calculateSafetyScore({
        lat: tourist.lat,
        lng: tourist.lng,
        destination,
        effectiveZones,
        nightMode: state.nightFactorEnabled,
        offlineSimulated: tourist.offlineSimulated,
      }),
    [tourist.lat, tourist.lng, tourist.offlineSimulated, destination, effectiveZones, state.nightFactorEnabled]
  );

  const chainVerification = useMemo(
    () => verifyChainIntegrity(state.blockchain),
    [state.blockchain]
  );

  const openIncidentCount = useMemo(
    () => state.incidents.filter((i) => i.status !== 'RESOLVED').length,
    [state.incidents]
  );

  const setViewMode = useCallback((mode: AppViewMode) => dispatch({ type: 'SET_VIEW_MODE', mode }), []);
  const setSplitShowMap = useCallback((show: boolean) => dispatch({ type: 'SET_SPLIT_SHOW_MAP', show }), []);
  const setLanguage = useCallback((language: LanguageCode) => dispatch({ type: 'SET_LANGUAGE', language }), []);
  const setNightFactor = useCallback((enabled: boolean) => dispatch({ type: 'SET_NIGHT_FACTOR', enabled }), []);
  const selectDestination = useCallback(
    (destinationId: DestinationId) => dispatch({ type: 'SELECT_DESTINATION', destinationId, now: Date.now() }),
    []
  );
  const moveTourist = useCallback(
    (lat: number, lng: number, source: 'SIMULATED' | 'GPS' = 'SIMULATED', logBlock = true) =>
      dispatch({ type: 'MOVE_TOURIST', lat, lng, source, logBlock, now: Date.now() }),
    []
  );
  const toggleOfflineSim = useCallback(
    () => dispatch({ type: 'TOGGLE_OFFLINE_SIM', now: Date.now() }),
    []
  );
  const startCheckIn = useCallback(
    (minutes: number) => dispatch({ type: 'START_CHECKIN', minutes, now: Date.now() }),
    []
  );
  const completeCheckIn = useCallback(
    () => dispatch({ type: 'COMPLETE_CHECKIN', now: Date.now() }),
    []
  );
  const triggerCheckInOverdue = useCallback(
    () => dispatch({ type: 'TRIGGER_CHECKIN_OVERDUE', now: Date.now() }),
    []
  );
  const triggerSOS = useCallback(
    (opts?: { source?: IncidentSource; title?: string; severity?: 'CAUTION' | 'CRITICAL' }) => {
      dispatch({
        type: 'TRIGGER_SOS',
        source: opts?.source ?? 'MANUAL_SOS',
        title: opts?.title ?? `Manual SOS Panic Activated (${DESTINATION_MAP[state.destinationId].name})`,
        severity: opts?.severity ?? 'CRITICAL',
        now: Date.now(),
      });
    },
    [state.destinationId]
  );
  const updateIncidentStatus = useCallback(
    (incidentId: string, status: IncidentStatus) =>
      dispatch({ type: 'UPDATE_INCIDENT_STATUS', incidentId, status, now: Date.now() }),
    []
  );
  const toggleZone = useCallback((zoneId: string) => dispatch({ type: 'TOGGLE_ZONE', zoneId }), []);
  const setZoneSeverity = useCallback(
    (zoneId: string, severity: ZoneSeverity) => dispatch({ type: 'SET_ZONE_SEVERITY', zoneId, severity }),
    []
  );
  const resetZones = useCallback(() => dispatch({ type: 'RESET_ZONES' }), []);
  const decodeSMS = useCallback((packedStr: string): boolean => {
    const decoded = unpackSMS(packedStr);
    if (!decoded) return false;
    dispatch({ type: 'DECODE_SMS', packedStr, now: Date.now() });
    return true;
  }, []);
  const tamperChainForDemo = useCallback(
    (blockIndex?: number) => {
      const target = blockIndex ?? Math.max(0, state.blockchain.length - 1);
      dispatch({ type: 'TAMPER_CHAIN', blockIndex: target });
    },
    [state.blockchain.length]
  );
  const restoreChain = useCallback(() => dispatch({ type: 'RESTORE_CHAIN' }), []);
  const verifyChain = useCallback(() => verifyChainIntegrity(state.blockchain), [state.blockchain]);
  const resetDemo = useCallback(() => dispatch({ type: 'RESET_DEMO', now: Date.now() }), []);

  const value = useMemo<SafetyContextValue>(
    () => ({
      state,
      destination,
      tourist,
      effectiveZones,
      riskBreakdown,
      chainVerification,
      openIncidentCount,
      setViewMode,
      setSplitShowMap,
      setLanguage,
      setNightFactor,
      selectDestination,
      moveTourist,
      toggleOfflineSim,
      startCheckIn,
      completeCheckIn,
      triggerCheckInOverdue,
      triggerSOS,
      updateIncidentStatus,
      toggleZone,
      setZoneSeverity,
      resetZones,
      decodeSMS,
      tamperChainForDemo,
      restoreChain,
      verifyChain,
      resetDemo,
    }),
    [
      state,
      destination,
      tourist,
      effectiveZones,
      riskBreakdown,
      chainVerification,
      openIncidentCount,
      setViewMode,
      setSplitShowMap,
      setLanguage,
      setNightFactor,
      selectDestination,
      moveTourist,
      toggleOfflineSim,
      startCheckIn,
      completeCheckIn,
      triggerCheckInOverdue,
      triggerSOS,
      updateIncidentStatus,
      toggleZone,
      setZoneSeverity,
      resetZones,
      decodeSMS,
      tamperChainForDemo,
      restoreChain,
      verifyChain,
      resetDemo,
    ]
  );

  return <SafetyContext.Provider value={value}>{children}</SafetyContext.Provider>;
}
