import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIsDesktop, useMediaQuery } from "./use-media-query";

describe("useMediaQuery & useIsDesktop", () => {
  let listeners: Record<string, ((e: { matches: boolean }) => void)[]> = {};
  let currentMatches: Record<string, boolean> = {};

  beforeEach(() => {
    listeners = {};
    currentMatches = {};

    window.matchMedia = vi.fn().mockImplementation((query: string) => {
      listeners[query] = listeners[query] || [];
      return {
        matches: Boolean(currentMatches[query]),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn((event: string, handler: (e: { matches: boolean }) => void) => {
          if (event === "change") listeners[query].push(handler);
        }),
        removeEventListener: vi.fn((event: string, handler: (e: { matches: boolean }) => void) => {
          if (event === "change") {
            listeners[query] = listeners[query].filter((h) => h !== handler);
          }
        }),
        dispatchEvent: vi.fn(),
      };
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to false on desktop query when matches is false (mobile)", () => {
    currentMatches["(min-width: 768px)"] = false;
    const { result } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(false);
  });

  it("returns true on desktop query when matches is true", () => {
    currentMatches["(min-width: 768px)"] = true;
    const { result } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(true);
  });

  it("reacts dynamically to media query changes", () => {
    currentMatches["(min-width: 768px)"] = false;
    const { result } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(false);

    act(() => {
      currentMatches["(min-width: 768px)"] = true;
      const handlers = listeners["(min-width: 768px)"] || [];
      handlers.forEach((h) => h({ matches: true }));
    });

    expect(result.current).toBe(true);
  });

  it("works with generic useMediaQuery query", () => {
    currentMatches["(max-width: 480px)"] = true;
    const { result } = renderHook(() => useMediaQuery("(max-width: 480px)"));
    expect(result.current).toBe(true);
  });
});
