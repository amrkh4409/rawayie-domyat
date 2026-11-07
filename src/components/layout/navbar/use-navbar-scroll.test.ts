import { describe, expect, it } from "vitest";

import { INITIAL_SCROLL, nextScrollState } from "./use-navbar-scroll";

function run(ys: number[]) {
  return ys.reduce((state, y) => nextScrollState(state, y), INITIAL_SCROLL);
}

describe("nextScrollState", () => {
  it("is not scrolled at the very top", () => {
    expect(run([0, 4])).toMatchObject({ scrolled: false, direction: "up" });
  });

  it("flags scrolled after the threshold and detects downward travel", () => {
    expect(run([0, 40, 120])).toMatchObject({ scrolled: true, direction: "down" });
  });

  it("ignores tiny jitter below the delta", () => {
    const state = run([0, 200, 197]);
    expect(state.direction).toBe("down");
  });

  it("flips to up after enough upward travel", () => {
    expect(run([0, 300, 280])).toMatchObject({ scrolled: true, direction: "up" });
  });

  it("always reports up near the top", () => {
    expect(run([0, 300, 500, 5])).toMatchObject({
      scrolled: false,
      direction: "up",
    });
  });

  it("returns the same object when nothing changed (no re-render)", () => {
    const a = nextScrollState(INITIAL_SCROLL, 0);
    expect(nextScrollState(a, 0)).toBe(a);
  });
});

