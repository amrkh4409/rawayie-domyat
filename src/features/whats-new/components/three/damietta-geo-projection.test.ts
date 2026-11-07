import { describe, expect, it } from "vitest";
import type { PlaceFlatView } from "@/types/api/place";
import {
  DAMIETTA_3D_REGIONS,
  DAMIETTA_ROAD_CORRIDORS,
  NILE_RIVER_WGS84_PATH,
  decluster3DPlaces,
  projectLngLatTo3D,
} from "./damietta-geo-projection";

describe("damietta-geo-projection", () => {
  it("projects real Damietta coordinates within the 3D terrain slab bounds", () => {
    DAMIETTA_3D_REGIONS.forEach((region) => {
      const [x, y, z] = projectLngLatTo3D(region.coords[0], region.coords[1]);
      expect(x).toBeGreaterThanOrEqual(-13.5);
      expect(x).toBeLessThanOrEqual(13.5);
      expect(z).toBeGreaterThanOrEqual(-11.5);
      expect(z).toBeLessThanOrEqual(11.5);
      expect(y).toBeCloseTo(0.35);
    });
  });

  it("places Ras El Bar north (-Z) of Central Damietta (+Z)", () => {
    const central = projectLngLatTo3D(31.8133, 31.4165);
    const rasElBar = projectLngLatTo3D(31.8188, 31.5165);
    expect(rasElBar[2]).toBeLessThan(central[2]);
  });

  it("places Shata & Ezbet El Borg east (+X) of New Damietta (-X)", () => {
    const newDamietta = projectLngLatTo3D(31.6668, 31.4385);
    const ezbetElBorg = projectLngLatTo3D(31.8415, 31.5036);
    const shata = projectLngLatTo3D(31.855, 31.412);
    expect(ezbetElBorg[0]).toBeGreaterThan(newDamietta[0]);
    expect(shata[0]).toBeGreaterThan(newDamietta[0]);
  });

  it("defines valid Nile River and arterial road corridors", () => {
    expect(NILE_RIVER_WGS84_PATH.length).toBeGreaterThanOrEqual(6);
    expect(DAMIETTA_ROAD_CORRIDORS.length).toBe(4);
  });

  it("de-clusters overlapping 3D places so pins never collide", () => {
    const mockOverlappingPlaces = Array.from({ length: 6 }, (_, i) => ({
      id: `place-${i}`,
      name: `Place ${i}`,
      slug: `place-${i}`,
      latitude: 31.4165 + i * 0.0001,
      longitude: 31.8133 + i * 0.0001,
      isFeatured: i === 0,
    })) as unknown as PlaceFlatView[];

    const declustered = decluster3DPlaces(mockOverlappingPlaces, 6, 0.85);
    expect(declustered).toHaveLength(6);

    for (let i = 0; i < declustered.length; i++) {
      for (let j = i + 1; j < declustered.length; j++) {
        const dist = Math.hypot(
          declustered[j].x - declustered[i].x,
          declustered[j].z - declustered[i].z,
        );
        expect(dist).toBeGreaterThan(0.75);
      }
    }
  });
});
