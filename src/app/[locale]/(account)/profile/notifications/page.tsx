import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import {
  Bell,
  MessageSquare,
  Newspaper,
  ShieldCheck,
  BadgeCheck,
  type LucideIcon,
} from "lucide-react";

import { getNotifications } from "@/lib/api/notifications";
import type { NotificationType } from "@/types/api/enums";
import { formatDate } from "@/lib/utils/format-date";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { Link } from "@/i18n/navigation";
import {
  MarkAllReadButton,
  NotificationRowActions,
} from "@/features/notifications/components/notification-actions";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 15;

const NOTIFICATION_ICONS: Record<NotificationType, LucideIcon> = {
  COMMENT_REPLY: MessageSquare,
  ARTICLE_PUBLISHED: Newspaper,
  COMMENT_MODERATED: ShieldCheck,
  ARTICLE_APPROVED: BadgeCheck,
  SYSTEM: Bell,
};

const NOTIFICATION_THEMES: Record<NotificationType, { iconColor: string; bg: string }> = {
  COMMENT_REPLY: { iconColor: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  ARTICLE_PUBLISHED: { iconColor: "text-emerald-600", bg: "bg-emerald-600/10 border-emerald-600/20" },
  COMMENT_MODERATED: { iconColor: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
  ARTICLE_APPROVED: { iconColor: "text-primary", bg: "bg-primary/10 border-primary/20" },
  SYSTEM: { iconColor: "text-muted-foreground", bg: "bg-muted border-border/40" },
};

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

  const typeLabels: Record<NotificationType, string> = {
    COMMENT_REPLY: t("types.COMMENT_REPLY"),
    ARTICLE_PUBLISHED: t("types.ARTICLE_PUBLISHED"),
    COMMENT_MODERATED: t("types.COMMENT_MODERATED"),
    ARTICLE_APPROVED: t("types.ARTICLE_APPROVED"),
    SYSTEM: t("types.SYSTEM"),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeInUp className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-2 border-b border-border/40">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Bell className="size-5" />
            </div>
            <span>{t("title")}</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
        {result?.unreadCount ? <MarkAllReadButton /> : null}
      </FadeInUp>

      {result === null ? (
        <FadeInUp>
          <EmptyState
            icon={Bell}
            title={t("loadError")}
            description={t("loadErrorDescription")}
          />
        </FadeInUp>
      ) : result.items.length === 0 ? (
        <FadeInUp>
          <EmptyState
            icon={Bell}
            title={t("emptyTitle")}
            description={t("emptyDescription")}
          />
        </FadeInUp>
      ) : (
        <div className="space-y-4">
          <StaggerContainer
            selector=".notification-row"
            className="grid grid-cols-1 gap-2.5"
            stagger={0.04}
          >
            {result.items.map((notification) => {
              const Icon = NOTIFICATION_ICONS[notification.type] ?? Bell;
              const theme = NOTIFICATION_THEMES[notification.type] ?? NOTIFICATION_THEMES.SYSTEM;
              const slug =
                typeof notification.payload?.slug === "string"
                  ? notification.payload.slug
                  : null;

              const content = (
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className={cn(
                      "size-10 shrink-0 rounded-2xl flex items-center justify-center border shadow-2xs",
                      theme.bg
                    )}
                    aria-hidden
                  >
                    <Icon className={cn("size-4.5", theme.iconColor)} />
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <p
                        className={cn(
                          "line-clamp-1 text-sm leading-snug",
                          notification.isRead
                            ? "font-medium text-muted-foreground"
                            : "font-bold text-foreground"
                        )}
                      >
                        {typeLabels[notification.type]}
                      </p>
                      <span className="text-[11px] text-muted-foreground shrink-0 font-medium">
                        {formatDate(notification.createdAt, locale)}
                      </span>
                    </div>
                    {slug ? (
                      <p className="text-xs text-primary/80 line-clamp-1 hover:underline mt-0.5 font-medium">
                        /articles/{slug}
                      </p>
                    ) : null}
                  </div>
                </div>
              );

              return (
                <div
                  key={notification.id}
                  className={cn(
                    "notification-row opacity-0 rounded-2xl border p-4 transition-all duration-200 shadow-2xs",
                    notification.isRead
                      ? "bg-card/70 border-border/50 hover:border-border hover:bg-card"
                      : "bg-primary/[0.04] border-primary/25 hover:border-primary/40 hover:bg-primary/[0.07]"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    {!notification.isRead ? (
                      <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                    ) : null}

                    {slug ? (
                      <Link
                        href={`/articles/${slug}`}
                        className="flex min-w-0 flex-1 items-start gap-3 group"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {content}
                      </div>
                    )}

                    <div className="shrink-0">
                      <NotificationRowActions
                        id={notification.id}
                        unread={!notification.isRead}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </StaggerContainer>

          <FadeInUp className="pt-2">
            {result.totalPages && result.totalPages > 1 ? (
              <Pagination page={result.page} totalPages={result.totalPages} />
            ) : null}
          </FadeInUp>
        </div>
      )}
    </div>
  );
}
