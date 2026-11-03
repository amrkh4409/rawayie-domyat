import type { RouteCoordinates, RouteSummary } from "../types";

/**
 * Calculates high-accuracy Haversine distance in meters between two coordinates.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return R * c;
}

/**
 * Projects point P onto line segment [A, B] on the local tangent plane.
 * Returns the closest point on the segment and the perpendicular distance in meters.
 */
export function projectPointOntoSegment(
  p: [number, number], // [lng, lat]
  a: [number, number], // [lng, lat]
  b: [number, number], // [lng, lat]
): {
  point: [number, number];
  t: number;
  distanceMeters: number;
} {
  const latRad = ((a[1] + b[1]) / 2) * (Math.PI / 180);
  const mPerDegLat = 111132.954;
  const mPerDegLng = 111412.84 * Math.cos(latRad);

  const ax = 0;
  const ay = 0;
  const bx = (b[0] - a[0]) * mPerDegLng;
  const by = (b[1] - a[1]) * mPerDegLat;
  const px = (p[0] - a[0]) * mPerDegLng;
  const py = (p[1] - a[1]) * mPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;

  let t = 0;
  if (lenSq > 0.0001) {
    t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  }

  const projLng = a[0] + t * (b[0] - a[0]);
  const projLat = a[1] + t * (b[1] - a[1]);

  const distanceMeters = calculateDistanceMeters(p[1], p[0], projLat, projLng);

  return {
    point: [projLng, projLat],
    t,
    distanceMeters,
  };
}

export interface ClosestPointResult {
  closestPoint: [number, number];
  segmentIndex: number;
  distanceToPolylineMeters: number;
  remainingCoordinates: [number, number][];
  remainingDistanceMeters: number;
}

/**
 * Finds the closest point on a route polyline to the user's current GPS position,
 * slices the remaining path starting from the user's position, and calculates
 * the remaining distance in meters.
 */
export function findClosestPointOnPolyline(
  coordinates: [number, number][],
  userLoc: RouteCoordinates,
): ClosestPointResult | null {
  if (!coordinates || coordinates.length < 2) return null;

  const userPoint: [number, number] = [userLoc.longitude, userLoc.latitude];
  let minDistance = Infinity;
  let bestSegmentIndex = 0;
  let bestClosestPoint: [number, number] = coordinates[0];

  for (let i = 0; i < coordinates.length - 1; i++) {
    const a = coordinates[i];
    const b = coordinates[i + 1];
    const proj = projectPointOntoSegment(userPoint, a, b);

    if (proj.distanceMeters < minDistance) {
      minDistance = proj.distanceMeters;
      bestSegmentIndex = i;
      bestClosestPoint = proj.point;
    }
  }

  // Slice the remaining route:
  // Starts directly at user's current GPS position, connects to the closest point,
  // then flows through all remaining original vertices to the destination.
  const remainingVertices = coordinates.slice(bestSegmentIndex + 1);
  const remainingCoordinates: [number, number][] = [
    userPoint,
    bestClosestPoint,
    ...remainingVertices,
  ];

  // Calculate sum of distances along remaining coordinates
  let remainingDistanceMeters = 0;
  for (let j = 0; j < remainingCoordinates.length - 1; j++) {
    const p1 = remainingCoordinates[j];
    const p2 = remainingCoordinates[j + 1];
    remainingDistanceMeters += calculateDistanceMeters(p1[1], p1[0], p2[1], p2[0]);
  }

  return {
    closestPoint: bestClosestPoint,
    segmentIndex: bestSegmentIndex,
    distanceToPolylineMeters: minDistance,
    remainingCoordinates,
    remainingDistanceMeters,
  };
}

/**
 * Estimates remaining duration in minutes based on remaining distance and initial route pace.
 */
export function calculateRemainingEtaMinutes(
  remainingDistanceMeters: number,
  baseRoute: RouteSummary | null,
): number {
  if (remainingDistanceMeters <= 20) return 0;
  if (!baseRoute || !baseRoute.distanceKm || !baseRoute.durationMinutes) {
    // Default fallback: ~30 km/h (500m per min)
    return Math.max(1, Math.round(remainingDistanceMeters / 500));
  }

  const baseDistanceMeters = baseRoute.distanceKm * 1000;
  if (baseDistanceMeters <= 0) return 0;

  const speedMetersPerMinute = baseDistanceMeters / baseRoute.durationMinutes;
  if (speedMetersPerMinute <= 0) return 1;

  const rawMinutes = remainingDistanceMeters / speedMetersPerMinute;
  return Math.max(1, Math.round(rawMinutes));
}

/**
 * Returns true if the user's distance to the nearest polyline segment exceeds the threshold (default: 50m).
 */
export function isOffRoute(
  distanceToPolylineMeters: number,
  thresholdMeters = 50,
): boolean {
  return distanceToPolylineMeters > thresholdMeters;
}

/**
 * Returns true if the user's location is within arrival proximity of the destination (default: 25m).
 */
export function hasArrivedAtDestination(
  userLoc: RouteCoordinates,
  destLoc: RouteCoordinates,
  thresholdMeters = 25,
): boolean {
  const dist = calculateDistanceMeters(
    userLoc.latitude,
    userLoc.longitude,
    destLoc.latitude,
    destLoc.longitude,
  );
  return dist <= thresholdMeters;
}

