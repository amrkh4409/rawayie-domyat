import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getUserById } from "@/lib/api/users";
import { ApiError, SessionExpiredError } from "@/lib/api/errors";
import { requireMinRole } from "@/lib/auth/require-role";
import { redirect } from "@/i18n/navigation";
import { UserDetailView } from "@/features/users/components/user-detail-view";
import type { AdminUserDetail } from "@/types/api/user";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id, locale } = await params;
  const next =
    locale === "en" ? `/en/admin/users/${id}` : `/admin/users/${id}`;
  const viewer = await requireMinRole("ADMIN", next, locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  let user: AdminUserDetail;
  try {
    user = await getUserById(id, { cookie: cookieHeader });
  } catch (err) {
    // Session died between the requireMinRole gate and this server-side data
    // fetch → send to login (mirrors requireMinRole's unauthenticated path).
    if (err instanceof SessionExpiredError) {
      redirect({ href: { pathname: "/login", query: { next } }, locale });
    }
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    throw err;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <UserDetailView user={user} viewerRole={viewer.role} locale={locale} />
    </div>
  );
}