import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type { PaginatedStyleB } from "@/types/api/envelopes";
import {
  type AdminUserDetail,
  type AdminUserListItem,
  type ChangeRoleBody,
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

export function getUser(id: string) {
  return apiFetch<AdminUserDetail>(`/users/${id}`);
}

export function changeRole(id: string, body: ChangeRoleBody) {
  return apiFetch<AdminUserDetail>(`/users/${id}/role`, {
    method: "PATCH",
    body,
  });
}

export function setBanned(id: string, isBanned: boolean) {
  return apiFetch<AdminUserDetail>(`/users/${id}/ban`, {
    method: "PATCH",
    body: { isBanned },
  });
}

/** SuperAdmin only — anonymize + soft-delete. */
export function deleteUser(id: string) {
  return apiFetch<void>(`/users/${id}`, { method: "DELETE" });
}
