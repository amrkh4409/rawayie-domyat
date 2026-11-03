import { describe, expect, it } from "vitest";
import {
  calculateDistanceMeters,
  projectPointOntoSegment,
  findClosestPointOnPolyline,
  calculateRemainingEtaMinutes,
  isOffRoute,
  hasArrivedAtDestination,
} from "./route-tracker";
import type { RouteSummary } from "../types";

describe("Route Tracker Utility", () => {
  it("calculates accurate distance between coordinates", () => {
    // Nile Corniche (approx 1.1 km)
    const p1 = { latitude: 31.4165, longitude: 31.8133 };
    const p2 = { latitude: 31.4265, longitude: 31.8133 };
    const dist = calculateDistanceMeters(p1.latitude, p1.longitude, p2.latitude, p2.longitude);

    expect(dist).toBeGreaterThan(1000);
    expect(dist).toBeLessThan(1200);
  });

  it("projects a point onto a line segment correctly", () => {
    // Segment from (31.8, 31.4) to (31.82, 31.4)
    const a: [number, number] = [31.8, 31.4];
    const b: [number, number] = [31.82, 31.4];

    // Midpoint projected
    const p: [number, number] = [31.81, 31.4005];
    const proj = projectPointOntoSegment(p, a, b);

    expect(proj.t).toBeCloseTo(0.5, 1);
    expect(proj.point[0]).toBeCloseTo(31.81, 3);
    expect(proj.point[1]).toBeCloseTo(31.4, 3);
    expect(proj.distanceMeters).toBeGreaterThan(0);
    expect(proj.distanceMeters).toBeLessThan(100);
  });

  it("finds closest point on a polyline and slices remaining coordinates", () => {
    const polyline: [number, number][] = [
      [31.8, 31.4],
      [31.81, 31.4],
      [31.82, 31.4],
      [31.82, 31.41],
    ];

    // User is near the second segment (between 31.81 and 31.82)
    const user = { latitude: 31.4001, longitude: 31.815 };
    const res = findClosestPointOnPolyline(polyline, user);

    expect(res).not.toBeNull();
    expect(res!.segmentIndex).toBe(1);
    expect(res!.distanceToPolylineMeters).toBeLessThan(30);

    // Remaining coordinates should start at user coordinates
    expect(res!.remainingCoordinates[0]).toEqual([user.longitude, user.latitude]);
    // Destination is preserved at the end
    expect(res!.remainingCoordinates[res!.remainingCoordinates.length - 1]).toEqual([31.82, 31.41]);
    expect(res!.remainingDistanceMeters).toBeGreaterThan(0);
  });

  it("detects off-route condition when user deviates beyond threshold", () => {
    expect(isOffRoute(20, 50)).toBe(false);
    expect(isOffRoute(65, 50)).toBe(true);
  });

  it("detects destination arrival within proximity threshold", () => {
    const dest = { latitude: 31.4165, longitude: 31.8133 };
    const nearUser = { latitude: 31.41655, longitude: 31.81332 }; // ~5-7m away
    const farUser = { latitude: 31.42, longitude: 31.82 }; // ~700m away

    expect(hasArrivedAtDestination(nearUser, dest, 25)).toBe(true);
    expect(hasArrivedAtDestination(farUser, dest, 25)).toBe(false);
  });

  it("calculates remaining ETA in minutes proportionately", () => {
    const mockBaseRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 10,
      durationMinutes: 20, // 30 km/h (500m/min)
      geometry: { type: "LineString", coordinates: [] },
      steps: [],
      origin: { latitude: 0, longitude: 0 },
      destination: { latitude: 0, longitude: 0 },
    };

    // 5 km left should be 10 minutes
    const eta5km = calculateRemainingEtaMinutes(5000, mockBaseRoute);
    expect(eta5km).toBe(10);

    // 0 meters left should be 0 minutes
    const eta0 = calculateRemainingEtaMinutes(10, mockBaseRoute);
    expect(eta0).toBe(0);
  });
});

