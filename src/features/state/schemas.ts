import { z } from 'zod';

export const DestinationIdSchema = z.enum([
  'madurai',
  'ooty',
  'goa',
  'manali',
  'tokyo',
  'paris',
]);

export const LanguageCodeSchema = z.enum(['en', 'ta', 'hi']);
export const AppViewModeSchema = z.enum(['split', 'command', 'tourist']);
export const TouristStatusSchema = z.enum(['OK', 'WRN', 'SOS']);
export const ZoneSeveritySchema = z.enum(['SAFE', 'CAUTION', 'RESTRICTED']);
export const IncidentStatusSchema = z.enum(['OPEN', 'ACKNOWLEDGED', 'DISPATCHED', 'RESOLVED']);
export const IncidentSourceSchema = z.enum([
  'MANUAL_SOS',
  'GEOFENCE_BREACH',
  'CHECKIN_OVERDUE',
  'OFFLINE_SMS',
  'RISK_THRESHOLD',
]);

export const DeviceLogEntrySchema = z.object({
  id: z.string(),
  time: z.string(),
  message: z.string(),
  tone: z.enum(['info', 'warning', 'danger', 'success']),
});

export const TouristProfileSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  nationality: z.string(),
  passportLast4: z.string(),
  bloodGroup: z.string(),
  emergencyContactName: z.string(),
  emergencyContactPhone: z.string(),
  did: z.string().min(8),
  validUntil: z.string(),
  destinationId: DestinationIdSchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  alt: z.number(),
  battery: z.number().min(0).max(100),
  status: TouristStatusSchema,
  offlineSimulated: z.boolean(),
  locationSource: z.enum(['SIMULATED', 'GPS']),
  nightMode: z.boolean(),
  checkInIntervalMinutes: z.number().positive(),
  checkInDeadline: z.number().nullable(),
  checkInActive: z.boolean(),
  deviceLogs: z.array(DeviceLogEntrySchema),
});

export const SOSIncidentSchema = z.object({
  id: z.string(),
  referenceCode: z.string(),
  touristId: z.string(),
  touristName: z.string(),
  touristDid: z.string(),
  destinationId: DestinationIdSchema,
  source: IncidentSourceSchema,
  title: z.string(),
  severity: z.enum(['CAUTION', 'CRITICAL']),
  status: IncidentStatusSchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  alt: z.number(),
  battery: z.number().min(0).max(100),
  createdAt: z.number(),
  acknowledgedAt: z.number().optional(),
  dispatchedAt: z.number().optional(),
  resolvedAt: z.number().optional(),
  smsPayload: z.string().optional(),
  notes: z.string().optional(),
  blockIndex: z.number().optional(),
});

export const BlockPayloadSchema = z.object({
  event: z.enum([
    'GENESIS',
    'ID_ISSUED',
    'CHECK_IN',
    'CHECKPOINT_CROSS',
    'SOS_TRIGGERED',
    'CHECKIN_OVERDUE',
    'INCIDENT_STATUS',
    'OFFLINE_SMS_DECODED',
    'DESTINATION_SWITCH',
  ]),
  summary: z.string(),
  touristId: z.string().optional(),
  touristName: z.string().optional(),
  did: z.string().optional(),
  destinationId: DestinationIdSchema.optional(),
  incidentId: z.string().optional(),
  status: z.string().optional(),
  zone: z.string().optional(),
  coords: z.object({ lat: z.number(), lng: z.number() }).optional(),
  packedSms: z.string().optional(),
});

export const DigitalIDBlockSchema = z.object({
  index: z.number().int().min(0),
  timestamp: z.number(),
  prevHash: z.string().length(64),
  payload: BlockPayloadSchema,
  hash: z.string().length(64),
});

export const ZoneOverrideSchema = z.object({
  active: z.boolean(),
  severity: ZoneSeveritySchema,
});

export const PersistedSafetyStateSchema = z.object({
  version: z.literal(2),
  destinationId: DestinationIdSchema,
  tourists: z.array(TouristProfileSchema).min(1),
  selectedTouristId: z.string(),
  incidents: z.array(SOSIncidentSchema),
  blockchain: z.array(DigitalIDBlockSchema).min(1),
  zoneOverrides: z.record(z.string(), ZoneOverrideSchema),
  tamperedBlockIndex: z.number().nullable(),
  language: LanguageCodeSchema,
  nightFactorEnabled: z.boolean(),
  viewMode: AppViewModeSchema,
  splitShowMap: z.boolean(),
});

export const BroadcastEnvelopeSchema = z.object({
  senderId: z.string(),
  updatedAt: z.number(),
  state: PersistedSafetyStateSchema,
});
