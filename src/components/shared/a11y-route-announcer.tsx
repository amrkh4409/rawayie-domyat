"use client";

import { useFocusOnRouteChange } from "@/hooks/use-focus-on-route-change";

/**
 * Thin client boundary that wires up accessibility hooks which require
 * client-side APIs (pathname observation, DOM focus). Rendered once in the
 * locale layout so it covers all route transitions app-wide.
 */
export function A11yRouteAnnouncer() {
  useFocusOnRouteChange();
  return null;
}
