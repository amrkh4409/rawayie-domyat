import { redirect } from "@/i18n/navigation";
import { getServerSession } from "./session";
import type { UserRole } from "@/types/api/enums";

/**
 * Hierarchical role check — mirrors the backend's @MinRole guard (§2.1/§5).
 * The `locale` param should come from the calling layout's params.locale.
 */
const ROLE_RANK: Record<UserRole, number> = {
  USER: 0,
  AUTHOR: 1,
  EDITOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

export async function requireMinRole(
  minRole: UserRole,
  currentPath: string,
  locale: string = "ar",
) {
  const user = await getServerSession();
  if (!user) {
    redirect({
      href: { pathname: "/login", query: { next: currentPath } },
      locale,
    });
  }
  if (ROLE_RANK[user!.role] < ROLE_RANK[minRole]) {
    redirect({ href: "/403", locale });
  }
  return user!;
}

/**
 * Shorthand when any authenticated user suffices — redirects to /login with
 * a `?next=` so the post-login redirect restores the original destination.
 */
export async function requireSession(currentPath: string, locale: string = "ar") {
  const user = await getServerSession();
  if (!user) {
    redirect({
      href: { pathname: "/login", query: { next: currentPath } },
      locale,
    });
  }
  return user!;
}
