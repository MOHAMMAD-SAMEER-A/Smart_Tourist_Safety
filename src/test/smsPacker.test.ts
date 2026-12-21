import { describe, it, expect } from 'vitest';
import { packSMS, unpackSMS } from '../features/offline/smsPacker';

describe('Offline SMS Telemetry Packer', () => {
  it('round-trips compressed coordinates, altitude, battery, and status under 40 chars', () => {
    const packed = packSMS({
      status: 'SOS',
      lat: 9.9195,
      lng: 78.1193,
      alt: 134,
      battery: 88,
    });

    expect(packed.length).toBeLessThanOrEqual(40);
    expect(packed).toBe('SOS#9920N78119E#A86B58');

    const decoded = unpackSMS(packed);
    expect(decoded).not.toBeNull();
    expect(decoded?.status).toBe('SOS');
    expect(decoded?.lat).toBeCloseTo(9.92, 3);
    expect(decoded?.lng).toBeCloseTo(78.119, 3);
    expect(decoded?.alt).toBe(134);
    expect(decoded?.battery).toBe(88);
  });

  it('rejects malformed or out-of-range payloads safely', () => {
    expect(unpackSMS('')).toBeNull();
    expect(unpackSMS('INVALID_STRING')).toBeNull();
    expect(unpackSMS('BAD#9920N78119E#A86B58')).toBeNull();
    expect(unpackSMS('SOS#999999N78119E#A86B58')).toBeNull();
    expect(unpackSMS('SOS#9920N78119E#A86BFF')).toBeNull();
  });
});
