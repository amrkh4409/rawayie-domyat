import type { PlaceFlatView } from "@/types/api/place";

export type DamiettaRegionId =
  | "centralDamietta"
  | "rasElBar"
  | "ezbetElBorg"
  | "newDamietta"
  | "shata";

export interface Damietta3DRegion {
  id: DamiettaRegionId;
  coords: [number, number]; // Real WGS84 [lng, lat]
  worldPos: [number, number, number]; // Projected 3D [x, y, z]
  cameraPos: [number, number, number]; // Optimal cinematic camera position
  cameraTarget: [number, number, number]; // Camera lookAt target
  color: string;
  elevation: number;
  radius: number;
}

export interface Declustered3DPlace {
  place: PlaceFlatView;
  x: number;
  y: number;
  z: number;
  color: string;
  isFeaturedOrTop: boolean;
  delay: number;
}

/**
 * Shared mutable scroll state updated by GSAP ScrollTrigger (0 -> 1)
 * and read inside R3F useFrame at 60/120fps with zero React re-render overhead.
 */
export interface DamiettaScrollState {
  /** Overall scroll progress across the 3D story (0 to 1) */
  progress: number;
  /** Stage 01 progress: Terrain, water, roads, and buildings emergence (0 to 1) */
  introReveal: number;
  /** Stage 02 progress: Regional camera tour (0 to 1) */
  tourProgress: number;
  /** Stage 03 progress: 3D-to-2D cartographic top-down transition (0 to 1) */
  mapHandoff: number;
  /** Active region index during Stage 02 (0 to 4) */
  activeRegionIndex: number;
  /** Optional manual region override when user clicks a region pill */
  manualRegionId: DamiettaRegionId | null;
  /** Selected real place ID in 3D view */
  selectedPlaceId: string | null;
}

export const GEO_ORIGIN_LNG = 31.805;
export const GEO_ORIGIN_LAT = 31.465;

/**
 * Projects real Damietta WGS84 [longitude, latitude] into 3D scene coordinates [x, y, z].
 * Preserves authentic geographic bearings (North = -Z, South = +Z, East = +X, West = -X)
 * with balanced western compression so all 5 regions sit harmoniously on the board.
 */
export function projectLngLatTo3D(
  lng: number,
  lat: number,
  elevation = 0.35,
): [number, number, number] {
  const rawDx = lng - GEO_ORIGIN_LNG;
  const rawDz = lat - GEO_ORIGIN_LAT;

  const compressedDx =
    rawDx < -0.06 ? -0.06 + (rawDx + 0.06) * 0.48 : rawDx;

  const x = Number((compressedDx * 145).toFixed(3));
  const z = Number((-rawDz * 165).toFixed(3));

  const clampedX = Math.max(-13.2, Math.min(13.2, x));
  const clampedZ = Math.max(-11.2, Math.min(11.2, z));

  return [clampedX, elevation, clampedZ];
}

/**
 * Checks if a 3D world coordinate [x, z] falls inside the Nile River channel or north of the coastline.
 */
export function isPointInWaterChannel(x: number, z: number): boolean {
  const nileCenterX = 1.85 + ((10 - z) / 20) * 0.85;
  if (Math.abs(x - nileCenterX) < 0.88 && z > -10.3 && z < 11.5) {
    return true;
  }
  if (z < -5.0 && !(x > -1.2 && x < 2.6 && z > -9.8)) {
    if (!(x > 3.3 && x < 8.5 && z > -8.6)) {
      return true;
    }
  }
  return false;
}

// Category fallback color palette (vibrant jewel tones)
const PALETTE_FALLBACKS = [
  "#2563eb", // Royal Sapphire
  "#06b6d4", // Coastal Cyan
  "#10b981", // Maritime Emerald
  "#8b5cf6", // Modern Violet
  "#f59e0b", // Artisan Amber
  "#ef4444", // Crimson Red
  "#ec4899", // Magenta Rose
];

/**
 * Projects real database places into 3D space and runs a deterministic spatial
 * de-clustering pass so nearby places in Central Damietta never collide or overlap.
 */
export function decluster3DPlaces(
  places: PlaceFlatView[],
  maxCount = 28,
  minDist = 0.88,
): Declustered3DPlace[] {
  const subset = places.slice(0, maxCount);
  const items: Declustered3DPlace[] = subset.map((place, idx) => {
    const [rawX, y, rawZ] = projectLngLatTo3D(
      place.longitude,
      place.latitude,
      0.38,
    );
    const angle = idx * 2.39996;
    const radius = (idx % 5) * 0.08;
    const color =
      place.category?.color ||
      PALETTE_FALLBACKS[idx % PALETTE_FALLBACKS.length];

    return {
      place,
      x: rawX + Math.cos(angle) * radius,
      y,
      z: rawZ + Math.sin(angle) * radius,
      color,
      isFeaturedOrTop: Boolean(place.isFeatured) || idx < 6,
      delay: (idx % 10) * 0.04,
    };
  });

  // Deterministic relaxation iterations to guarantee minDist separation
  for (let iter = 0; iter < 18; iter++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const dx = items[j].x - items[i].x;
        const dz = items[j].z - items[i].z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          const overlap = (minDist - dist) * 0.52;
          const angle = dist > 0.0001 ? Math.atan2(dz, dx) : (i + j) * 1.1;
          const pushX = Math.cos(angle) * overlap;
          const pushZ = Math.sin(angle) * overlap;

          items[i].x -= pushX;
          items[i].z -= pushZ;
          items[j].x += pushX;
          items[j].z += pushZ;
        }
      }
    }

    // Keep all pins on land and outside the Nile channel
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const nileCenterX = 1.85 + ((10 - item.z) / 20) * 0.85;
      if (Math.abs(item.x - nileCenterX) < 0.95) {
        item.x =
          item.x < nileCenterX ? nileCenterX - 1.05 : nileCenterX + 1.05;
      }
      item.x = Number(Math.max(-12.5, Math.min(11.5, item.x)).toFixed(3));
      item.z = Number(Math.max(-9.2, Math.min(10.4, item.z)).toFixed(3));
    }
  }

  return items;
}

export const DAMIETTA_3D_REGIONS: Damietta3DRegion[] = [
  {
    id: "centralDamietta",
    coords: [31.8133, 31.4165],
    worldPos: projectLngLatTo3D(31.8133, 31.4165, 0.38),
    cameraPos: [3.2, 5.2, 14.5],
    cameraTarget: [1.2, 0.6, 7.8],
    color: "#2563eb", // Royal Heritage Blue
    elevation: 0.38,
    radius: 3.8,
  },
  {
    id: "rasElBar",
    coords: [31.8188, 31.5165],
    worldPos: projectLngLatTo3D(31.8188, 31.5165, 0.36),
    cameraPos: [1.2, 4.8, -2.5],
    cameraTarget: [2.0, 0.5, -8.4],
    color: "#06b6d4", // Coastal Cyan
    elevation: 0.36,
    radius: 3.0,
  },
  {
    id: "ezbetElBorg",
    coords: [31.8415, 31.5036],
    worldPos: projectLngLatTo3D(31.8415, 31.5036, 0.36),
    cameraPos: [8.5, 4.8, -0.6],
    cameraTarget: [5.3, 0.5, -6.3],
    color: "#10b981", // Maritime Emerald
    elevation: 0.36,
    radius: 2.8,
  },
  {
    id: "newDamietta",
    coords: [31.6668, 31.4385],
    worldPos: projectLngLatTo3D(31.6668, 31.4385, 0.38),
    cameraPos: [-12.2, 5.2, 9.8],
    cameraTarget: [-9.8, 0.6, 4.4],
    color: "#8b5cf6", // Modern Violet
    elevation: 0.38,
    radius: 3.6,
  },
  {
    id: "shata",
    coords: [31.855, 31.412],
    worldPos: projectLngLatTo3D(31.855, 31.412, 0.37),
    cameraPos: [10.5, 5.0, 14.2],
    cameraTarget: [7.2, 0.55, 8.6],
    color: "#f59e0b", // Artisan Amber / Gold
    elevation: 0.37,
    radius: 3.0,
  },
];

/**
 * Real geographical path of the Damietta Nile Branch:
 * Flows from South-West of Central Damietta through the city core,
 * then North-Northeast between Ras El Bar (west bank) and Ezbet El Borg (east bank)
 * to the El-Lesan confluence with the Mediterranean Sea.
 */
export const NILE_RIVER_WGS84_PATH: [number, number][] = [
  [31.785, 31.385],
  [31.798, 31.402],
  [31.811, 31.4165], // Central Damietta bend
  [31.816, 31.435],
  [31.821, 31.458],
  [31.825, 31.482],
  [31.828, 31.503], // Between Ras El Bar & Ezbet El Borg
  [31.826, 31.524], // El-Lesan Confluence with Mediterranean
];

/**
 * Primary arterial road corridors with vibrant district colors.
 */
export const DAMIETTA_ROAD_CORRIDORS: {
  id: string;
  name: string;
  color: string;
  points: [number, number][];
}[] = [
  {
    id: "west-nile-corniche",
    name: "Damietta – Ras El Bar Road",
    color: "#06b6d4", // Vibrant Coastal Cyan
    points: [
      [31.8133, 31.4165],
      [31.814, 31.445],
      [31.816, 31.478],
      [31.8188, 31.5165],
    ],
  },
  {
    id: "east-nile-ezbet",
    name: "Damietta – Ezbet El Borg Road",
    color: "#10b981", // Maritime Emerald
    points: [
      [31.8133, 31.4165],
      [31.824, 31.448],
      [31.833, 31.478],
      [31.8415, 31.5036],
    ],
  },
  {
    id: "new-damietta-port-highway",
    name: "International Coastal & Port Highway",
    color: "#3b82f6", // Electric Royal Blue
    points: [
      [31.8133, 31.4165],
      [31.775, 31.432],
      [31.758, 31.478],
      [31.715, 31.452],
      [31.6668, 31.4385],
    ],
  },
  {
    id: "shata-furniture-highway",
    name: "Damietta – Shata Furniture Highway",
    color: "#f59e0b", // Artisan Amber
    points: [
      [31.8133, 31.4165],
      [31.835, 31.414],
      [31.855, 31.412],
    ],
  },
];
