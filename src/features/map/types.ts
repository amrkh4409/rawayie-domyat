export type TransportMode = "driving" | "walking" | "cycling";

export interface RouteCoordinates {
  latitude: number;
  longitude: number;
}

export interface RouteStep {
  instruction: string;
  distance: number; // meters
  duration: number; // seconds
}

export interface RouteSummary {
  mode: TransportMode;
  distanceKm: number;
  durationMinutes: number;
  geometry: GeoJSON.LineString;
  steps: RouteStep[];
  origin: RouteCoordinates;
  destination: RouteCoordinates;
}

export interface MapViewportState {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}
