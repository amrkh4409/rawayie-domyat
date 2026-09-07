import type { UserRole } from "@/types/api/enums";

/**
 * §7.1 — hierarchical role rank (USER < AUTHOR < EDITOR < ADMIN < SUPER_ADMIN).
 * Single source of truth used by the server-side guards and this UX layer, so
 * client-facing permission checks can never drift from route enforcement.
 */
export const ROLE_RANK: Record<UserRole, number> = {
  USER: 0,
  AUTHOR: 1,
  EDITOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

/**
 * §7.1 — the roles a viewer is allowed to assign to another user, shown in the
 * admin role-selector. An ADMIN ranks 3 and may continue assigning up to EDITOR
 * (never ADMIN/SUPER_ADMIN); only SUPER_ADMIN may assign every role.
 */
export function assignableRoles(viewerRole: UserRole): UserRole[] {
  if (viewerRole === "SUPER_ADMIN") {
    return ["USER", "AUTHOR", "EDITOR", "ADMIN", "SUPER_ADMIN"];
  }
  if (viewerRole === "ADMIN") {
    return ["USER", "AUTHOR", "EDITOR"];
  }
  return [];
}

/**
 * §7.1 — may the viewer ban the target? ADMIN cannot ban a SUPER_ADMIN
 * (same-ranked, cannot escalate against a peer). Everything else is fair game
 * for ADMIN+; EDITOR and below can never ban.
 */
export function canBan(viewerRole: UserRole, targetRole: UserRole): boolean {
  if (viewerRole === "SUPER_ADMIN") return true;
  if (viewerRole === "ADMIN") return targetRole !== "SUPER_ADMIN";
  return false;
}

/**
 * §7.1 — deleting a user (anonymize + soft-delete) is SUPER_ADMIN-only.
 */
export function canDelete(viewerRole: UserRole): boolean {
  return viewerRole === "SUPER_ADMIN";
}
