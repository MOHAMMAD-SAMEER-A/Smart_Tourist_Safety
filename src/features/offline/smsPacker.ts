import type { PackedTelemetry, TouristStatus } from '../../types/safety';

/**
 * Offline SMS Compression & Packing Utility (preserved & upgraded from v1).
 * Compresses tourist telemetry into a sub-40 character string for low-bandwidth SMS relays.
 * Format: <STATUS>#<LAT_INT><DIR><LNG_INT><DIR>#A<ALT_HEX>B<BATT_HEX>
 * Example: "SOS#09919N78119E#A86B58"
 */
export function packSMS(data: PackedTelemetry): string {
  const status = data.status.toUpperCase().slice(0, 3);
  const latVal = Math.round(Math.abs(data.lat) * 1000);
  const latDir = data.lat >= 0 ? 'N' : 'S';
  const lngVal = Math.round(Math.abs(data.lng) * 1000);
  const lngDir = data.lng >= 0 ? 'E' : 'W';
  const altHex = Math.max(0, Math.round(data.alt)).toString(16).toUpperCase();
  const batHex = Math.max(0, Math.min(100, Math.round(data.battery))).toString(16).toUpperCase();

  return `${status}#${latVal}${latDir}${lngVal}${lngDir}#A${altHex}B${batHex}`;
}

const VALID_STATUSES = new Set<TouristStatus>(['OK', 'WRN', 'SOS']);

export function unpackSMS(packedStr: string): PackedTelemetry | null {
  if (!packedStr || typeof packedStr !== 'string') return null;

  const parts = packedStr.trim().toUpperCase().split('#');
  if (parts.length !== 3) return null;

  const [statusRaw, coordPart, sysPart] = parts;
  if (!statusRaw || !coordPart || !sysPart) return null;
  if (!VALID_STATUSES.has(statusRaw as TouristStatus)) return null;

  const coordMatch = coordPart.match(/^(\d{1,6})([NS])(\d{1,6})([EW])$/);
  if (!coordMatch) return null;

  const latInt = Number.parseInt(coordMatch[1] ?? '', 10);
  const lngInt = Number.parseInt(coordMatch[3] ?? '', 10);
  if (Number.isNaN(latInt) || Number.isNaN(lngInt)) return null;

  const lat = (coordMatch[2] === 'S' ? -1 : 1) * (latInt / 1000);
  const lng = (coordMatch[4] === 'W' ? -1 : 1) * (lngInt / 1000);

  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  const sysMatch = sysPart.match(/^A([0-9A-F]+)B([0-9A-F]+)$/);
  if (!sysMatch) return null;

  const alt = Number.parseInt(sysMatch[1] ?? '', 16);
  const battery = Number.parseInt(sysMatch[2] ?? '', 16);
  if (Number.isNaN(alt) || Number.isNaN(battery) || battery > 100) return null;

  return {
    status: statusRaw as TouristStatus,
    lat,
    lng,
    alt,
    battery,
  };
}
