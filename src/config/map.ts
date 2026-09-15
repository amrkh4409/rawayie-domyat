export const MAPBOX_TOKEN =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
  "pk.eyJ1IjoiYW1ya2hhMWVkIiwiYSI6ImNtdTAyZzhsZTBmbXIyeXIyaGQ2eWs4eHYifQ.p6StMI3_yauSzELazM2E3Q";

/** Mapbox uses [longitude, latitude] */
export const DAMIETTA_CENTER: [number, number] = [31.8133, 31.4165];
export const DEFAULT_MAP_ZOOM = 12.5;

export const MAP_STYLES = {
  light: "mapbox://styles/mapbox/light-v11",
  dark: "mapbox://styles/mapbox/dark-v11",
  streets: "mapbox://styles/mapbox/streets-v12",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export type MapStyleKey = keyof typeof MAP_STYLES;

export type DamiettaPresetKey =
  | "centralDamietta"
  | "rasElBar"
  | "newDamietta"
  | "ezbetElBorg"
  | "damiettaPort";

export interface DamiettaPreset {
  key: DamiettaPresetKey;
  coords: [number, number]; // [lng, lat]
  zoom: number;
  pitch?: number;
  bearing?: number;
}

export const DAMIETTA_PRESETS: DamiettaPreset[] = [
  { key: "centralDamietta", coords: [31.8133, 31.4165], zoom: 14.5, pitch: 30 },
  { key: "rasElBar", coords: [31.8188, 31.5165], zoom: 14.2, pitch: 35 },
  { key: "newDamietta", coords: [31.6668, 31.4385], zoom: 14.0, pitch: 20 },
  { key: "ezbetElBorg", coords: [31.8415, 31.5036], zoom: 14.2, pitch: 25 },
  { key: "damiettaPort", coords: [31.758, 31.478], zoom: 14.0, pitch: 30 },
];
