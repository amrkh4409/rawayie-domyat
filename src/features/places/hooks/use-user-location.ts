"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LocationErrorCode =
  | "PERMISSION_DENIED"
  | "POSITION_UNAVAILABLE"
  | "TIMEOUT"
  | "NOT_SUPPORTED";

export interface LocationError {
  code: LocationErrorCode;
  message: string;
}

export interface UseUserLocationReturn {
  location: Coordinates | null;
  loading: boolean;
  error: string | null;
  errorCode: LocationErrorCode | null;
  requestLocation: () => Promise<Coordinates>;
  startWatchingLocation: (
    onUpdate?: (coords: Coordinates) => void,
    onError?: (err: LocationError) => void,
  ) => void;
  stopWatchingLocation: () => void;
  clearLocation: () => void;
  clearError: () => void;
}

function parseGeolocationError(err: unknown): LocationError {
  if (err && typeof err === "object" && "code" in err) {
    const geoErr = err as GeolocationPositionError;
    switch (geoErr.code) {
      case geoErr.PERMISSION_DENIED:
        return {
          code: "PERMISSION_DENIED",
          message: geoErr.message || "Location permission was denied",
        };
      case geoErr.POSITION_UNAVAILABLE:
        return {
          code: "POSITION_UNAVAILABLE",
          message: geoErr.message || "Position unavailable / GPS turned off",
        };
      case geoErr.TIMEOUT:
        return {
          code: "TIMEOUT",
          message: geoErr.message || "Location request timed out",
        };
    }
  }
  return {
    code: "POSITION_UNAVAILABLE",
    message: err instanceof Error ? err.message : "Failed to retrieve location",
  };
}

export function useUserLocation(): UseUserLocationReturn {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<LocationErrorCode | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const onUpdateCallbackRef = useRef<((coords: Coordinates) => void) | null>(null);
  const onErrorCallbackRef = useRef<((err: LocationError) => void) | null>(null);

  const stopWatchingLocation = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof window !== "undefined" &&
      navigator?.geolocation?.clearWatch
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    onUpdateCallbackRef.current = null;
    onErrorCallbackRef.current = null;
  }, []);

  const requestLocation = useCallback((): Promise<Coordinates> => {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) {
        const errObj: LocationError = {
          code: "NOT_SUPPORTED",
          message: "Geolocation is not supported by your browser",
        };
        setError(errObj.message);
        setErrorCode(errObj.code);
        setLoading(false);
        reject(errObj);
        return;
      }

      setLoading(true);
      setError(null);
      setErrorCode(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: Coordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setLocation(coords);
          setLoading(false);
          resolve(coords);
        },
        (err) => {
          const parsed = parseGeolocationError(err);
          setError(parsed.message);
          setErrorCode(parsed.code);
          setLoading(false);
          reject(parsed);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      );
    });
  }, []);

  const startWatchingLocation = useCallback(
    (
      onUpdate?: (coords: Coordinates) => void,
      onError?: (err: LocationError) => void,
    ) => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) {
        const errObj: LocationError = {
          code: "NOT_SUPPORTED",
          message: "Geolocation is not supported by your browser",
        };
        setError(errObj.message);
        setErrorCode(errObj.code);
        onError?.(errObj);
        return;
      }

      onUpdateCallbackRef.current = onUpdate || null;
      onErrorCallbackRef.current = onError || null;

      // Clear any existing watcher first
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }

      try {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const coords: Coordinates = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            setLocation(coords);
            if (onUpdateCallbackRef.current) {
              onUpdateCallbackRef.current(coords);
            }
          },
          (err) => {
            const parsed = parseGeolocationError(err);
            setError(parsed.message);
            setErrorCode(parsed.code);
            if (onErrorCallbackRef.current) {
              onErrorCallbackRef.current(parsed);
            }
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
        );
      } catch (e) {
        const parsed = parseGeolocationError(e);
        setError(parsed.message);
        setErrorCode(parsed.code);
        if (onErrorCallbackRef.current) {
          onErrorCallbackRef.current(parsed);
        }
      }
    },
    [],
  );

  const clearLocation = useCallback(() => {
    stopWatchingLocation();
    setLocation(null);
    setError(null);
    setErrorCode(null);
  }, [stopWatchingLocation]);

  const clearError = useCallback(() => {
    setError(null);
    setErrorCode(null);
  }, []);

  // Cleanup watcher on unmount
  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof window !== "undefined" &&
        navigator?.geolocation?.clearWatch
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  return {
    location,
    loading,
    error,
    errorCode,
    requestLocation,
    startWatchingLocation,
    stopWatchingLocation,
    clearLocation,
    clearError,
  };
}
