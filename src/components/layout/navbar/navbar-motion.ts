"use client";

import gsap from "gsap";

/**
 * Shared GSAP vocabulary so all three navbar looks move with the same rhythm.
 * Only transform / opacity / clip-path are animated (GPU-composited) — never
 * height, width or max-height, which force layout on every frame.
 */
export const NAV_EASE = {
  out: "expo.out",
  soft: "power3.out",
  inOut: "power3.inOut",
  in: "power2.in",
} as const;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Duration helper: collapses to 0 for reduced-motion users. */
export function dur(seconds: number): number {
  return prefersReducedMotion() ? 0 : seconds;
}

export interface GlideBounds {
  x: number;
  width: number;
}

/** Glide an absolutely-positioned indicator onto `target` (physical coords, RTL-safe). */
export function glideTo(
  indicator: HTMLElement | null,
  target: HTMLElement | GlideBounds | null,
  { immediate = false }: { immediate?: boolean } = {},
) {
  if (!indicator) return;
  if (!target) {
    gsap.to(indicator, { autoAlpha: 0, duration: dur(0.25), ease: NAV_EASE.soft });
    return;
  }

  const x = "x" in target ? target.x : target.offsetLeft;
  const width = "width" in target ? target.width : target.offsetWidth;

  gsap.to(indicator, {
    x,
    width,
    autoAlpha: 1,
    duration: immediate ? 0 : dur(0.4),
    ease: NAV_EASE.out,
    overwrite: "auto",
  });
}

export { gsap };

