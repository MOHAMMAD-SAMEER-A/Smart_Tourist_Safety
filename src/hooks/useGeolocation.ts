import { useCallback, useState } from 'react';
import type { LatLng } from '../types/safety';

export interface GeolocationResult {
  locating: boolean;
  error: string | null;
  locate: (onSuccess: (coords: LatLng) => void, onFallback: () => void) => void;
}

export function useGeolocation(): GeolocationResult {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = useCallback(
    (onSuccess: (coords: LatLng) => void, onFallback: () => void) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setError('Geolocation unavailable — using simulated destination coordinates.');
        onFallback();
        return;
      }

      setLocating(true);
      setError(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocating(false);
          onSuccess({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          setLocating(false);
          setError(`${err.message || 'Location permission denied'} — falling back to preset simulation.`);
          onFallback();
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    },
    []
  );

  return { locating, error, locate };
}
