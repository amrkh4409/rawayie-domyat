// src/features/map/utils/marker-visibility-engine.ts

import type { PlaceFlatView } from "@/types/api/place";

/**
 * Centralized zoom thresholds for Mapbox GL progressive marker rendering.
 * Tailored for Damietta governorate & city scale (default map zoom = 12.5).
 */
export const MAP_ZOOM_THRESHOLDS = {
  /** Regional / Governorate overview (zoom < 11.5) */
  LOW_MAX: 11.5,
  /** District / City overview (11.5 <= zoom < 14.0) */
  MEDIUM_MAX: 14.0,
  /** Neighborhood / Street level (14.0 <= zoom < 16.0) */
  HIGH_MAX: 16.0,
  /** Building / Immediate vicinity (zoom >= 16.0) */
} as const;

export type ZoomTier = "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

export type MarkerRepresentation = "circle" | "small-marker" | "default-marker";

export type PlaceImportance = "HIGH" | "NORMAL";

export interface MarkerVisibilityResult {
  placeId: string;
  visible: boolean;
  representation: MarkerRepresentation;
  showLabel: boolean;
  importance: PlaceImportance;
}

export interface MarkerVisibilityOptions {
  isSelected?: boolean;
  minZoom?: number;
}

/**
 * Determines current zoom tier from numeric map zoom level.
 */
export function getZoomTier(zoom: number): ZoomTier {
  if (zoom < MAP_ZOOM_THRESHOLDS.LOW_MAX) {
    return "LOW";
  }
  if (zoom < MAP_ZOOM_THRESHOLDS.MEDIUM_MAX) {
    return "MEDIUM";
  }
  if (zoom < MAP_ZOOM_THRESHOLDS.HIGH_MAX) {
    return "HIGH";
  }
  return "VERY_HIGH";
}

/**
 * Evaluates whether a place is considered high importance.
 * - Featured places are explicitly high importance.
 * - Genuine transport hubs & terminals are high importance for city navigation.
 */
export function getPlaceImportance(
  place: Pick<PlaceFlatView, "id" | "isFeatured" | "category" | "name" | "slug">,
): PlaceImportance {
  if (place.isFeatured) {
    return "HIGH";
  }

  // Major transport terminals act as primary navigation landmarks
  if (place.category?.slug === "transportation") {
    const name = (place.name || "").toLowerCase();
    const slug = (place.slug || "").toLowerCase();
    const isMajorHub =
      name.includes("موقف") ||
      name.includes("محطة قطار") ||
      name.includes("مرسى") ||
      name.includes("معدية") ||
      name.includes("ميناء") ||
      slug.includes("terminal") ||
      slug.includes("station") ||
      slug.includes("ferry") ||
      slug.includes("port");

    if (isMajorHub) {
      return "HIGH";
    }
  }

  return "NORMAL";
}

/**
 * Evaluates visibility and marker visual representation based on current map zoom.
 * Pure function: zero DOM, zero React state, fully decoupled and testable.
 */
export function evaluateMarkerVisibility(
  place: Pick<PlaceFlatView, "id" | "isFeatured" | "category" | "name" | "slug">,
  zoom: number,
  options?: MarkerVisibilityOptions,
): MarkerVisibilityResult {
  const importance = getPlaceImportance(place);

  // If currently selected by user, always render as default marker with label
  if (options?.isSelected) {
    return {
      placeId: place.id,
      visible: true,
      representation: "default-marker",
      showLabel: true,
      importance,
    };
  }

  // Configurable minimum zoom constraint
  if (options?.minZoom !== undefined && zoom < options.minZoom) {
    return {
      placeId: place.id,
      visible: false,
      representation: "circle",
      showLabel: false,
      importance,
    };
  }

  const tier = getZoomTier(zoom);

  // IMPORTANT PLACES (remain prominent at lower zoom levels)
  if (importance === "HIGH") {
    switch (tier) {
      case "LOW":
      case "MEDIUM":
      case "HIGH":
        return {
          placeId: place.id,
          visible: true,
          representation: "default-marker",
          showLabel: false,
          importance: "HIGH",
        };
      case "VERY_HIGH":
        return {
          placeId: place.id,
          visible: true,
          representation: "default-marker",
          showLabel: true,
          importance: "HIGH",
        };
    }
  }

  // NORMAL PLACES (progressive visibility: circle -> small marker -> default marker -> default + label)
  switch (tier) {
    case "LOW":
      return {
        placeId: place.id,
        visible: true,
        representation: "circle",
        showLabel: false,
        importance: "NORMAL",
      };
    case "MEDIUM":
      return {
        placeId: place.id,
        visible: true,
        representation: "small-marker",
        showLabel: false,
        importance: "NORMAL",
      };
    case "HIGH":
      return {
        placeId: place.id,
        visible: true,
        representation: "default-marker",
        showLabel: false,
        importance: "NORMAL",
      };
    case "VERY_HIGH":
      return {
        placeId: place.id,
        visible: true,
        representation: "default-marker",
        showLabel: true,
        importance: "NORMAL",
      };
  }
}
