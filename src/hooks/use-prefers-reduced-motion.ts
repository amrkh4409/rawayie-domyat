"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const SERVER_SNAPSHOT = false;

/**
 * SSR-safe matchMedia hook. useSyncExternalStore reads the media query on the
 * FIRST client render (no flash of animation-gated state) and keeps initial
 * HTML / SSR free of matchMedia (an entrance animation decision belongs to
 * the client, §17). With OS reduce-motion the HeroSection timeline simply
 * never starts.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
}