// src/features/map/utils/marker-visibility-engine.test.ts

import { describe, it, expect } from "vitest";
import {
  getZoomTier,
  getPlaceImportance,
  evaluateMarkerVisibility,
  MAP_ZOOM_THRESHOLDS,
} from "./marker-visibility-engine";
import type { PlaceFlatView } from "@/types/api/place";

const createMockPlace = (overrides?: Partial<PlaceFlatView>): PlaceFlatView =>
  ({
    id: "place-1",
    slug: "ras-el-bar-lighthouse",
    name: "Ras El Bar Lighthouse",
    shortDescription: "Iconic lighthouse",
    address: "Ras El Bar",
    status: "PUBLISHED",
    latitude: 31.52,
    longitude: 31.82,
    phone: null,
    email: null,
    website: null,
    facebook: null,
    instagram: null,
    googleMapsUrl: null,
    openingHours: null,
    isFeatured: false,
    isVerified: true,
    viewCount: 100,
    coverImageUrl: null,
    category: {
      id: "cat-1",
      slug: "landmark",
      icon: "landmark",
      color: "#0075ff",
      name: "Landmarks",
    },
    isFallbackLocale: false,
    mediaCount: { images: 1, videos: 0 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }) as PlaceFlatView;

describe("Marker Visibility Engine", () => {
  describe("getZoomTier", () => {
    it("correctly identifies LOW tier below threshold", () => {
      expect(getZoomTier(8)).toBe("LOW");
      expect(getZoomTier(10)).toBe("LOW");
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.LOW_MAX - 0.1)).toBe("LOW");
    });

    it("correctly identifies MEDIUM tier", () => {
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.LOW_MAX)).toBe("MEDIUM");
      expect(getZoomTier(12.5)).toBe("MEDIUM");
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.MEDIUM_MAX - 0.1)).toBe("MEDIUM");
    });

    it("correctly identifies HIGH tier", () => {
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.MEDIUM_MAX)).toBe("HIGH");
      expect(getZoomTier(15.0)).toBe("HIGH");
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.HIGH_MAX - 0.1)).toBe("HIGH");
    });

    it("correctly identifies VERY_HIGH tier", () => {
      expect(getZoomTier(MAP_ZOOM_THRESHOLDS.HIGH_MAX)).toBe("VERY_HIGH");
      expect(getZoomTier(17.5)).toBe("VERY_HIGH");
      expect(getZoomTier(20)).toBe("VERY_HIGH");
    });
  });

  describe("getPlaceImportance", () => {
    it("marks featured places as HIGH importance", () => {
      const place = createMockPlace({ isFeatured: true });
      expect(getPlaceImportance(place)).toBe("HIGH");
    });

    it("marks regular unfeatured places as NORMAL importance", () => {
      const place = createMockPlace({ isFeatured: false });
      expect(getPlaceImportance(place)).toBe("NORMAL");
    });

    it("marks genuine transport terminals as HIGH importance", () => {
      const station = createMockPlace({
        isFeatured: false,
        name: "موقف دمياط القديم",
        category: {
          id: "cat-trans",
          slug: "transportation",
          icon: "bus",
          color: "#059669",
          name: "Transportation",
        },
      });
      expect(getPlaceImportance(station)).toBe("HIGH");
    });
  });

  describe("evaluateMarkerVisibility for Normal Places", () => {
    const normalPlace = createMockPlace({ isFeatured: false });

    it("renders as small circle at far zoom (LOW)", () => {
      const res = evaluateMarkerVisibility(normalPlace, 9);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("circle");
      expect(res.showLabel).toBe(false);
      expect(res.importance).toBe("NORMAL");
    });

    it("renders as small marker at medium zoom (MEDIUM)", () => {
      const res = evaluateMarkerVisibility(normalPlace, 12.5);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("small-marker");
      expect(res.showLabel).toBe(false);
    });

    it("renders as default marker at close zoom (HIGH)", () => {
      const res = evaluateMarkerVisibility(normalPlace, 15);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(false);
    });

    it("renders as default marker with label at very close zoom (VERY_HIGH)", () => {
      const res = evaluateMarkerVisibility(normalPlace, 17);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(true);
    });
  });

  describe("evaluateMarkerVisibility for Important Places", () => {
    const importantPlace = createMockPlace({ isFeatured: true });

    it("remains visible as default marker even at far zoom (LOW)", () => {
      const res = evaluateMarkerVisibility(importantPlace, 9);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(false);
      expect(res.importance).toBe("HIGH");
    });

    it("maintains default marker at medium zoom (MEDIUM)", () => {
      const res = evaluateMarkerVisibility(importantPlace, 12.5);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(false);
    });

    it("shows label at very close zoom (VERY_HIGH)", () => {
      const res = evaluateMarkerVisibility(importantPlace, 16.5);
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(true);
    });
  });

  describe("Selected Place and Custom Overrides", () => {
    it("always renders selected place as default marker with label at any zoom", () => {
      const normalPlace = createMockPlace({ isFeatured: false });
      // At zoom 8, normal places are circles, but selected place should be default-marker
      const res = evaluateMarkerVisibility(normalPlace, 8, { isSelected: true });
      expect(res.visible).toBe(true);
      expect(res.representation).toBe("default-marker");
      expect(res.showLabel).toBe(true);
    });

    it("respects minZoom constraint if specified", () => {
      const place = createMockPlace({ isFeatured: false });
      const res = evaluateMarkerVisibility(place, 10, { minZoom: 13 });
      expect(res.visible).toBe(false);
    });
  });
});
