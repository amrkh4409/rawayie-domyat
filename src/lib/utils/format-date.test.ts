import { describe, expect, it } from "vitest";

import { formatDate, formatRelativeTime } from "./format-date";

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

describe("formatRelativeTime", () => {
  const base = new Date("2026-08-24T12:00:00Z");

  it("returns just now for very recent times", () => {
    const tenSecsAgo = new Date("2026-08-24T11:59:50Z");
    expect(formatRelativeTime(tenSecsAgo, "en", base)).toBe("Just now");
    expect(formatRelativeTime(tenSecsAgo, "ar", base)).toBe("الآن");
  });

  it("formats minutes ago", () => {
    const fiveMinsAgo = new Date("2026-08-24T11:55:00Z");
    expect(formatRelativeTime(fiveMinsAgo, "en", base)).toBe("5 minutes ago");
    expect(formatRelativeTime(fiveMinsAgo, "ar", base)).toMatch(/دقائق/);
  });

  it("formats hours ago", () => {
    const twoHoursAgo = new Date("2026-08-24T10:00:00Z");
    expect(formatRelativeTime(twoHoursAgo, "en", base)).toBe("2 hours ago");
    expect(formatRelativeTime(twoHoursAgo, "ar", base)).toMatch(/ساعت/);
  });

  it("falls back to formatDate for > 7 days", () => {
    const tenDaysAgo = new Date("2026-08-14T12:00:00Z");
    expect(formatRelativeTime(tenDaysAgo, "en", base)).toBe("August 14, 2026");
  });
});