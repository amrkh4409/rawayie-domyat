import { MAPBOX_TOKEN } from "@/config/map";
import type { RouteCoordinates, RouteSummary, TransportMode } from "../types";

const PROFILE_MAP: Record<TransportMode, string> = {
  driving: "driving",
  walking: "walking",
  cycling: "cycling",
};

export async function fetchMapboxRoute(
  origin: RouteCoordinates,
  destination: RouteCoordinates,
  mode: TransportMode = "driving",
  signal?: AbortSignal,
): Promise<RouteSummary | null> {
  if (!MAPBOX_TOKEN) {
    throw new Error("Mapbox access token is missing");
  }

  const profile = PROFILE_MAP[mode] || "driving";
  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinates}?geometries=geojson&overview=full&steps=true&access_token=${MAPBOX_TOKEN}`;

  const res = await fetch(url, { signal });

  if (!res.ok) {
    throw new Error(`Mapbox directions error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  if (!data.routes || data.routes.length === 0) {
    return null;
  }

  const primaryRoute = data.routes[0];
  const distanceKm = Math.round((primaryRoute.distance / 1000) * 10) / 10;
  const durationMinutes = Math.max(1, Math.round(primaryRoute.duration / 60));

  interface MapboxStep {
    maneuver?: { instruction?: string };
    distance: number;
    duration: number;
  }

  const steps =
    primaryRoute.legs?.[0]?.steps?.map((step: MapboxStep) => ({
      instruction: step.maneuver?.instruction || "",
      distance: step.distance,
      duration: step.duration,
    })) || [];

  const rawCoords: [number, number][] = primaryRoute.geometry.coordinates || [];
  const exactCoordinates: [number, number][] = [
    [origin.longitude, origin.latitude],
    ...rawCoords,
    [destination.longitude, destination.latitude],
  ];

  return {
    mode,
    distanceKm,
    durationMinutes,
    geometry: {
      type: "LineString",
      coordinates: exactCoordinates,
    },
    steps,
    origin,
    destination,
  };
}

/**
 * Fetch high-accuracy street-following route geometry across an ordered sequence of 2+ stops.
 * Uses Mapbox Directions API with full geometry overview to flow smoothly along the road network.
 */
export async function fetchMultiStopMapboxRoute(
  stops: { longitude: number; latitude: number }[],
  mode: TransportMode = "driving",
  signal?: AbortSignal,
): Promise<{
  geometry: GeoJSON.LineString;
  distanceKm: number;
  durationMinutes: number;
} | null> {
  if (stops.length < 2) return null;
  if (!MAPBOX_TOKEN) {
    throw new Error("Mapbox access token is missing");
  }

  const profile = PROFILE_MAP[mode] || "driving";
  const coordinates = stops
    .map((s) => `${s.longitude},${s.latitude}`)
    .join(";");
  const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinates}?geometries=geojson&overview=full&steps=false&access_token=${MAPBOX_TOKEN}`;

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.routes || data.routes.length === 0) return null;

    const primaryRoute = data.routes[0];
    const distanceKm = Math.round((primaryRoute.distance / 1000) * 10) / 10;
    const durationMinutes = Math.max(1, Math.round(primaryRoute.duration / 60));

    const exactCoordinates: [number, number][] = [
      [stops[0].longitude, stops[0].latitude],
      ...(primaryRoute.geometry?.coordinates || []),
      [stops[stops.length - 1].longitude, stops[stops.length - 1].latitude],
    ];

    return {
      geometry: {
        type: "LineString",
        coordinates: exactCoordinates,
      },
      distanceKm,
      durationMinutes,
    };
  } catch {
    return null;
  }
}

