// src/features/map/utils/transport-filter.ts

import type { PlaceFlatView } from "@/types/api/place";
import type { TransportRouteFlatView } from "@/types/api/transport";

/**
 * Detects whether a place or slug represents an intermediate transit stop waypoint
 * rather than an established transport station/terminal.
 */
export function isTransitStopWaypoint(name: string = "", slug: string = ""): boolean {
  const cleanName = (name || "").trim().toLowerCase();
  const cleanSlug = (slug || "").trim().toLowerCase();

  const intermediatePatterns = [
    /محط[ةه]\s*توقف/i,
    /نقط[ةه]\s*توقف/i,
    /نقط[ةه]\s*مسار/i,
    /نقط[ةه]\s*ركوب/i,
    /نقط[ةه]\s*نزول/i,
    /موقف\s*توقف/i,
    /\btransit\s*stop\b/i,
    /\bintermediate\s*stop\b/i,
    /\bwaypoint\b/i,
    /\bbus\s*stop\b/i,
    /\bstop[-_ ]?\d+/i,
    /^stop\b/i,
  ];

  return intermediatePatterns.some(
    (pattern) => pattern.test(cleanName) || pattern.test(cleanSlug),
  );
}

/**
 * Determines whether a place should be shown as a permanent place marker on the main map.
 * - Non-transportation places (hospitals, schools, landmarks, mosques, etc.) are always shown.
 * - In transportation:
 *   - Intermediate transit stop waypoints (without genuine station facilities) are HIDDEN from the main map.
 *     They are only revealed along their route polyline during "direction time" (route preview/inspection).
 *   - Genuine stations/terminals (origins/destinations with station facilities, railway stations,
 *     bus terminals, ferry docks) are SHOWN.
 */
export function isStationOrStandardPlace(
  place: PlaceFlatView,
  transportRoutes: TransportRouteFlatView[] = [],
): boolean {
  // Non-transportation places are always genuine physical landmarks
  if (place.category?.slug !== "transportation") {
    return true;
  }

  const name = (place.name || "").trim().toLowerCase();
  const slug = (place.slug || "").trim().toLowerCase();

  // 1. If explicitly named or slugged as an intermediate stop waypoint, it is NOT a station -> ALWAYS HIDE from main map
  if (isTransitStopWaypoint(name, slug)) {
    return false;
  }

  // 2. Genuine station/terminal keywords in Arabic or English
  const stationKeywords = [
    "موقف",
    "محطة قطار",
    "محطة حافلات",
    "محطة الأتوبيس",
    "محطة السكة الحديد",
    "مرسى",
    "معدية",
    "مجمع مواقف",
    "مطار",
    "ميناء",
    "سوبرجيت",
    "محطة مترو",
    "محطة ترام",
    "terminal",
    "railway",
    "station",
    "ferry",
    "dock",
    "port",
    "airport",
    "superjet",
  ];

  if (stationKeywords.some((kw) => name.includes(kw) || slug.includes(kw))) {
    return true;
  }

  // 3. Check if linked as an origin or destination of any route (and not a transit stop waypoint)
  const isLinkedAsStation = transportRoutes.some(
    (r) =>
      r.origin?.id === place.id ||
      r.destination?.id === place.id ||
      r.origin?.slug === place.slug ||
      r.destination?.slug === place.slug,
  );

  if (isLinkedAsStation) {
    return true;
  }

  // 4. Established places with phone, website, verification, or featured badge
  if (place.isVerified || place.isFeatured || place.phone || place.website) {
    return true;
  }

  return false;
}
