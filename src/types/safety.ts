export type LanguageCode = 'en' | 'ta' | 'hi';

export type ThemeMode = 'dark' | 'light';

export type AppViewMode = 'split' | 'command' | 'tourist';

export type DestinationId =
  | 'madurai'
  | 'ooty'
  | 'goa'
  | 'manali'
  | 'tokyo'
  | 'paris';

export type TouristStatus = 'OK' | 'WRN' | 'SOS';

export type ZoneSeverity = 'SAFE' | 'CAUTION' | 'RESTRICTED';

export type IncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'DISPATCHED' | 'RESOLVED';

export type IncidentSource =
  | 'MANUAL_SOS'
  | 'GEOFENCE_BREACH'
  | 'CHECKIN_OVERDUE'
  | 'OFFLINE_SMS'
  | 'RISK_THRESHOLD';

export type FacilityType = 'POLICE' | 'HOSPITAL' | 'HELPDESK';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface EmergencyContact {
  label: string;
  number: string;
  description: string;
}

export interface EmergencyFacility {
  id: string;
  name: string;
  type: FacilityType;
  lat: number;
  lng: number;
  phone: string;
  open24h: boolean;
}

export interface SafetyZone {
  id: string;
  destinationId: DestinationId;
  name: string;
  severity: ZoneSeverity;
  active: boolean;
  advisory: string;
  riskPenalty: number; // 0-60 penalty applied to safety score when inside
  points: [number, number][]; // [lat, lng]
}

export interface EnvironmentalFactors {
  weatherRisk: number; // 0-100 (higher = riskier)
  crowdDensity: number; // 0-100
  nightRisk: number; // 0-100
  terrainRisk: number; // 0-100
}

export interface RiskBreakdown {
  score: number; // 0-100 Safety Score (higher = safer)
  level: 'SAFE' | 'CAUTION' | 'CRITICAL';
  terrainWeatherScore: number; // 0-100 component safety
  crowdScore: number; // 0-100 component safety
  nightScore: number; // 0-100 component safety
  proximityScore: number; // 0-100 component safety
  zonePenalty: number; // 0-60 subtracted
  activeZoneName: string | null;
  activeZoneSeverity: ZoneSeverity | null;
  nearestFacility: EmergencyFacility | null;
  nearestFacilityKm: number | null;
  advisory: string;
}

export interface DestinationPreset {
  id: DestinationId;
  name: string;
  regionLabel: string;
  country: string;
  countryCode: string;
  isIndia: boolean;
  center: LatLng;
  zoom: number;
  altitudeMeters: number;
  defaultNightMode: boolean;
  headlineAdvisory: string;
  emergencyContacts: EmergencyContact[];
  facilities: EmergencyFacility[];
  zones: SafetyZone[];
  factors: EnvironmentalFactors;
  seedIncidents: {
    title: string;
    category: IncidentSource;
    severity: 'CAUTION' | 'CRITICAL';
    status: IncidentStatus;
    minutesAgo: number;
    acknowledgedMinutesAgo?: number;
    dispatchedMinutesAgo?: number;
    resolvedMinutesAgo?: number;
    lat: number;
    lng: number;
    touristName: string;
  }[];
}

export interface DeviceLogEntry {
  id: string;
  time: string;
  message: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
}

export interface TouristProfile {
  id: string;
  name: string;
  nationality: string;
  passportLast4: string;
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  did: string;
  validUntil: string;
  destinationId: DestinationId;
  lat: number;
  lng: number;
  alt: number;
  battery: number;
  status: TouristStatus;
  offlineSimulated: boolean;
  locationSource: 'SIMULATED' | 'GPS';
  nightMode: boolean;
  checkInIntervalMinutes: number;
  checkInDeadline: number | null; // epoch ms
  checkInActive: boolean;
  deviceLogs: DeviceLogEntry[];
}

export interface SOSIncident {
  id: string;
  referenceCode: string;
  touristId: string;
  touristName: string;
  touristDid: string;
  destinationId: DestinationId;
  source: IncidentSource;
  title: string;
  severity: 'CAUTION' | 'CRITICAL';
  status: IncidentStatus;
  lat: number;
  lng: number;
  alt: number;
  battery: number;
  createdAt: number;
  acknowledgedAt?: number;
  dispatchedAt?: number;
  resolvedAt?: number;
  smsPayload?: string;
  notes?: string;
  blockIndex?: number;
}

export type BlockEventType =
  | 'GENESIS'
  | 'ID_ISSUED'
  | 'CHECK_IN'
  | 'CHECKPOINT_CROSS'
  | 'SOS_TRIGGERED'
  | 'CHECKIN_OVERDUE'
  | 'INCIDENT_STATUS'
  | 'OFFLINE_SMS_DECODED'
  | 'DESTINATION_SWITCH';

export interface BlockPayload {
  event: BlockEventType;
  summary: string;
  touristId?: string;
  touristName?: string;
  did?: string;
  destinationId?: DestinationId;
  incidentId?: string;
  status?: string;
  zone?: string;
  coords?: LatLng;
  packedSms?: string;
}

export interface DigitalIDBlock {
  index: number;
  timestamp: number;
  prevHash: string;
  payload: BlockPayload;
  hash: string;
}

export interface ChainVerificationResult {
  isValid: boolean;
  checkedAt: number;
  totalBlocks: number;
  failedBlockIndex: number | null;
  errorDetails: string | null;
}

export interface PackedTelemetry {
  status: TouristStatus;
  lat: number;
  lng: number;
  alt: number;
  battery: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface PersistedSafetyState {
  version: number;
  destinationId: DestinationId;
  tourists: TouristProfile[];
  selectedTouristId: string;
  incidents: SOSIncident[];
  blockchain: DigitalIDBlock[];
  zoneOverrides: Record<string, { active: boolean; severity: ZoneSeverity }>;
  tamperedBlockIndex: number | null;
  language: LanguageCode;
  nightFactorEnabled: boolean;
  viewMode: AppViewMode;
  splitShowMap: boolean;
}
