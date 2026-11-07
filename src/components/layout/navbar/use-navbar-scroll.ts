"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export type ScrollDirection = "up" | "down";

export interface ScrollSnapshot {
  scrolled: boolean;
  direction: ScrollDirection;
  /** Y position where the current direction was last confirmed. */
  anchor: number;
}

export interface ScrollOptions {
  /** px from the top after which the bar counts as "scrolled". */
  scrolledAt?: number;
  /** Minimum travel (px) before a direction flip is accepted — kills jitter. */
  delta?: number;
}

export const INITIAL_SCROLL: ScrollSnapshot = {
  scrolled: false,
  direction: "up",
  anchor: 0,
};

/**
 * Pure threshold logic (unit-tested). Direction only flips after `delta` px of
 * travel from the last anchor, and is always "up" near the top so a hiding
 * navbar can never get stuck hidden at the page start.
 */
export function nextScrollState(
  prev: ScrollSnapshot,
  y: number,
  { scrolledAt = 8, delta = 6 }: ScrollOptions = {},
): ScrollSnapshot {
  const scrolled = y > scrolledAt;

  if (y <= scrolledAt) {
    return prev.scrolled === false && prev.direction === "up" && prev.anchor === y
      ? prev
      : { scrolled: false, direction: "up", anchor: y };
  }

  const travelled = y - prev.anchor;
  let direction = prev.direction;
  let anchor = prev.anchor;

  if (travelled > delta) {
    direction = "down";
    anchor = y;
  } else if (travelled < -delta) {
    direction = "up";
    anchor = y;
  } else if (
    (prev.direction === "down" && y > prev.anchor) ||
    (prev.direction === "up" && y < prev.anchor)
  ) {
    // keep the anchor trailing the furthest point in the current direction
    anchor = y;
  }

  if (
    scrolled === prev.scrolled &&
    direction === prev.direction &&
    anchor === prev.anchor
  ) {
    return prev;
  }
  return { scrolled, direction, anchor };
}

/**
 * One passive, rAF-throttled scroll listener. React state only changes when a
 * threshold flips (scrolled / direction), never per pixel. Continuous values
 * (progress) are written straight to a CSS variable on `progressRef`.
 */
export function useNavbarScroll(
  options: ScrollOptions & { progressRef?: RefObject<HTMLElement | null> } = {},
) {
  const { scrolledAt = 8, delta = 6, progressRef } = options;
  const [scrolled, setScrolled] = useState(false);
  const [direction, setDirection] = useState<ScrollDirection>("up");
  const snapshot = useRef<ScrollSnapshot>(INITIAL_SCROLL);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const next = nextScrollState(snapshot.current, y, { scrolledAt, delta });
      if (next !== snapshot.current) {
        snapshot.current = next;
        setScrolled(next.scrolled);
        setDirection(next.direction);
      }

      const el = progressRef?.current;
      if (el) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, y / max) : 0;
        el.style.setProperty("--nav-progress", progress.toFixed(4));
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [scrolledAt, delta, progressRef]);

  return { scrolled, direction };
}

