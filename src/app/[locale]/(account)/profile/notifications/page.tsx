import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Bell } from "lucide-react";

import { getNotifications } from "@/lib/api/notifications";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { NotificationsManager } from "@/features/notifications/components/notifications-manager";

const PAGE_SIZE = 15;

function resolvePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export async function generateMetadata() {
  const t = await getTranslations("account.notifications");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("account.notifications");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("NEXT_LOCALE")?.value || "ar") as "ar" | "en";

  let result: Awaited<ReturnType<typeof getNotifications>> | null = null;
  try {
    result = await getNotifications(
      { page: resolvePage(sp.page), limit: PAGE_SIZE },
      { cookie: cookieStore.toString() },
    );
  } catch {
    result = null;
  }

  if (result === null) {
    return (
      <FadeInUp className="space-y-6">
        <EmptyState
          icon={Bell}
          title={t("loadError")}
          description={t("loadErrorDescription")}
        />
      </FadeInUp>
    );
  }

  return (
    <NotificationsManager
      initialItems={result.items}
      initialUnreadCount={result.unreadCount ?? 0}
      initialTotal={result.total ?? result.items.length}
      page={result.page}
      totalPages={result.totalPages ?? 1}
      locale={locale}
    />
  );
}
