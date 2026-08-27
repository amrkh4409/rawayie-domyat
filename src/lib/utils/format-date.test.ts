import { describe, expect, it } from "vitest";

import { formatDate } from "./format-date";

describe("formatDate", () => {
  it("formats en-US", () => {
    expect(formatDate("2026-08-24", "en")).toBe("August 24, 2026");
  });

  it("formats ar-EG", () => {
    expect(formatDate("2026-08-24", "ar")).toMatch(/أغسطس|٨|8/);
  });

  it("accepts Date objects", () => {
    expect(formatDate(new Date("2026-08-24T12:00:00Z"), "en")).toBe(
      "August 24, 2026",
    );
  });
});