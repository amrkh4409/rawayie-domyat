"use client";

import { useCallback, useRef } from "react";

/**
 * Debounce a fire-and-forget callback. The timer lives in a ref so a fresh
 * callback identity (e.g. inline closures in render) never resets debouncing
 * semantics — only the trailing edge fires, `delay` ms after the last call.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number,
) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  return useCallback(
    (...args: Args) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => fn(...args), delay);
    },
    [fn, delay],
  );
}