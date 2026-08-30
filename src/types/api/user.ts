import type { UserRole } from "./enums";

/** Exactly these 5 fields — no bio, no timestamps (§39.5: /users/me never echoes bio). */
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
}

export interface AdminUserListItem extends SafeUser {
  isActive: boolean;
  isBanned: boolean;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUserListItem {
  bio: string | null;
  emailVerifiedAt: string | null;
  updatedAt: string;
}

export interface UpdateProfileBody {
  name?: string;
  /** Null clears the bio (write-only through this surface, RFC §19 quirk). */
  bio?: string | null;
  avatarUrl?: string | null;
}

export interface ChangeRoleBody {
  role: UserRole;
}

export interface UserListParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
}
