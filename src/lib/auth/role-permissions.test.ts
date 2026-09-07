import { describe, expect, it } from "vitest";

import {
  ROLE_RANK,
  assignableRoles,
  canBan,
  canDelete,
} from "@/lib/auth/role-permissions";

describe("ROLE_RANK (§7.1 matrix)", () => {
  it("orders USER < AUTHOR < EDITOR < ADMIN < SUPER_ADMIN", () => {
    expect(ROLE_RANK.USER).toBe(0);
    expect(ROLE_RANK.AUTHOR).toBe(1);
    expect(ROLE_RANK.EDITOR).toBe(2);
    expect(ROLE_RANK.ADMIN).toBe(3);
    expect(ROLE_RANK.SUPER_ADMIN).toBe(4);
  });
});

describe("assignableRoles (§7.1)", () => {
  it("SUPER_ADMIN can assign every role", () => {
    expect(assignableRoles("SUPER_ADMIN")).toEqual([
      "USER",
      "AUTHOR",
      "EDITOR",
      "ADMIN",
      "SUPER_ADMIN",
    ]);
  });

  it("ADMIN caps at EDITOR — never includes ADMIN or SUPER_ADMIN", () => {
    expect(assignableRoles("ADMIN")).toEqual(["USER", "AUTHOR", "EDITOR"]);
    expect(assignableRoles("ADMIN")).not.toContain("ADMIN");
    expect(assignableRoles("ADMIN")).not.toContain("SUPER_ADMIN");
  });

  it("EDITOR and below can assign nothing", () => {
    expect(assignableRoles("EDITOR")).toEqual([]);
    expect(assignableRoles("AUTHOR")).toEqual([]);
    expect(assignableRoles("USER")).toEqual([]);
  });
});

describe("canBan (§7.1)", () => {
  it("SUPER_ADMIN can ban anyone, including a peer", () => {
    expect(canBan("SUPER_ADMIN", "USER")).toBe(true);
    expect(canBan("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
  });

  it("ADMIN cannot ban a SUPER_ADMIN", () => {
    expect(canBan("ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canBan("ADMIN", "ADMIN")).toBe(true);
    expect(canBan("ADMIN", "EDITOR")).toBe(true);
  });

  it("EDITOR and below can never ban", () => {
    expect(canBan("EDITOR", "USER")).toBe(false);
    expect(canBan("AUTHOR", "USER")).toBe(false);
    expect(canBan("USER", "USER")).toBe(false);
  });
});

describe("canDelete (§7.1)", () => {
  it("is SUPER_ADMIN-only", () => {
    expect(canDelete("SUPER_ADMIN")).toBe(true);
    expect(canDelete("ADMIN")).toBe(false);
    expect(canDelete("EDITOR")).toBe(false);
    expect(canDelete("USER")).toBe(false);
  });
});
