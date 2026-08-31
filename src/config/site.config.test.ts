import { describe, expect, it } from "vitest";

import { ADMIN_NAV, visibleNavItems } from "./site.config";

describe("visibleNavItems", () => {
  it.each(["USER", "AUTHOR"] as const)("%s sees no admin nav items", (role) => {
    expect(visibleNavItems(role)).toEqual([]);
  });

  it("EDITOR sees 6 items — no Users, no Audit Log", () => {
    const items = visibleNavItems("EDITOR");
    expect(items).toHaveLength(6);
    expect(items.some((item) => item.href === "/admin/users")).toBe(false);
    expect(items.some((item) => item.href === "/admin/audit-log")).toBe(false);
  });

  it("ADMIN sees 7 items — Users added, no Audit Log", () => {
    const items = visibleNavItems("ADMIN");
    expect(items).toHaveLength(7);
    expect(items.some((item) => item.href === "/admin/users")).toBe(true);
    expect(items.some((item) => item.href === "/admin/audit-log")).toBe(false);
  });

  it("SUPER_ADMIN sees all 8 items", () => {
    const items = visibleNavItems("SUPER_ADMIN");
    expect(items).toHaveLength(8);
    expect(items).toEqual(ADMIN_NAV);
  });
});