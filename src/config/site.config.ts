import type { UserRole } from "@/types/api/enums";
import { ROLE_RANK } from "@/lib/auth/role-permissions";

export interface AdminNavItem {
  key: string;
  href: string;
  minRole: UserRole;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { key: "dashboard", href: "/admin/dashboard", minRole: "EDITOR" },
  { key: "articles", href: "/admin/articles", minRole: "EDITOR" },
  { key: "comments", href: "/admin/comments", minRole: "EDITOR" },
  { key: "categories", href: "/admin/categories", minRole: "EDITOR" },
  { key: "tags", href: "/admin/tags", minRole: "EDITOR" },
  { key: "media", href: "/admin/media", minRole: "EDITOR" },
  { key: "menus", href: "/admin/menus", minRole: "ADMIN" },
  { key: "users", href: "/admin/users", minRole: "ADMIN" },
  { key: "settings", href: "/admin/settings", minRole: "ADMIN" },
  { key: "auditLog", href: "/admin/audit-log", minRole: "SUPER_ADMIN" },
];

export function visibleNavItems(role: UserRole): AdminNavItem[] {
  return ADMIN_NAV.filter((item) => ROLE_RANK[role] >= ROLE_RANK[item.minRole]);
}