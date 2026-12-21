import { createContext, useContext } from 'react';
import type {
  AppViewMode,
  ChainVerificationResult,
  DestinationId,
  DestinationPreset,
  IncidentSource,
  IncidentStatus,
  LanguageCode,
  PersistedSafetyState,
  RiskBreakdown,
  SafetyZone,
  TouristProfile,
  ZoneSeverity,
} from '../../types/safety';

export interface SafetyContextValue {
  state: PersistedSafetyState;
  destination: DestinationPreset;
  tourist: TouristProfile;
  effectiveZones: SafetyZone[];
  riskBreakdown: RiskBreakdown;
  chainVerification: ChainVerificationResult;
  openIncidentCount: number;
  setViewMode: (mode: AppViewMode) => void;
  setSplitShowMap: (show: boolean) => void;
  setLanguage: (language: LanguageCode) => void;
  setNightFactor: (enabled: boolean) => void;
  selectDestination: (destinationId: DestinationId) => void;
  moveTourist: (lat: number, lng: number, source?: 'SIMULATED' | 'GPS', logBlock?: boolean) => void;
  toggleOfflineSim: () => void;
  startCheckIn: (minutes: number) => void;
  completeCheckIn: () => void;
  triggerCheckInOverdue: () => void;
  triggerSOS: (opts?: {
    source?: IncidentSource;
    title?: string;
    severity?: 'CAUTION' | 'CRITICAL';
  }) => void;
  updateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  toggleZone: (zoneId: string) => void;
  setZoneSeverity: (zoneId: string, severity: ZoneSeverity) => void;
  resetZones: () => void;
  decodeSMS: (packedStr: string) => boolean;
  tamperChainForDemo: (blockIndex?: number) => void;
  restoreChain: () => void;
  verifyChain: () => ChainVerificationResult;
  resetDemo: () => void;
}

export const SafetyContext = createContext<SafetyContextValue | null>(null);

export function useSafety(): SafetyContextValue {
  const ctx = useContext(SafetyContext);
  if (!ctx) {
    throw new Error('useSafety must be used within a SafetyProvider');
  }
  return ctx;
}
