import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type { PaginatedStyleB } from "@/types/api/envelopes";
import type { UserRole } from "@/types/api/enums";
import {
  type AdminUserDetail,
  type AdminUserListItem,
  type SafeUser,
  type UpdateProfileBody,
  type UserListParams,
} from "@/types/api/user";

export function getMe() {
  return apiFetch<SafeUser>("/users/me");
}

export function updateMe(body: UpdateProfileBody) {
  return apiFetch<SafeUser>("/users/me", { method: "PATCH", body });
}

export function getUsers(params: UserListParams = {}) {
  return apiFetch<PaginatedStyleB<AdminUserListItem>>("/users", {
    query: params as Record<string, string | number | undefined>,
  }).then((page) => normalizeList<AdminUserListItem>(page));
}

/** ADMIN+ — single user detail for the admin/users/[id] view.
 * Server-side calls must forward the cookie header to authenticate. */
export function getUserById(id: string, serverHeaders?: Record<string, string>) {
  return apiFetch<AdminUserDetail>(`/users/${id}`, { headers: serverHeaders });
}

/** ADMIN+ — PATCH /users/:id/role, body { role }. */
export function assignUserRole(id: string, role: UserRole) {
  return apiFetch<AdminUserDetail>(`/users/${id}/role`, {
    method: "PATCH",
    body: { role },
  });
}

/**
 * ADMIN+ — PATCH /users/:id/ban, body { isBanned: boolean } (confirmed
 * against BanUserDto): true bans, false lifts the ban.
 */
export function toggleUserBan(id: string, isBanned: boolean) {
  return apiFetch<AdminUserDetail>(`/users/${id}/ban`, {
    method: "PATCH",
    body: { isBanned },
  });
}

/** SuperAdmin only — anonymize + soft-delete. */
export function deleteUser(id: string) {
  return apiFetch<void>(`/users/${id}`, { method: "DELETE" });
}
