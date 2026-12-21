let fallbackCounter = 0;

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackCounter.toString(36)}`;
}

export function createIncidentRef(destinationCode: string, timestamp: number): string {
  const tail = (timestamp % 100000).toString(36).toUpperCase().padStart(4, '0');
  const salt = Math.floor((timestamp / 13) % 1296).toString(36).toUpperCase().padStart(2, '0');
  return `KVC-${destinationCode.toUpperCase()}-${tail}${salt}`;
}
