"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Bell, CheckCheck, Loader2, Sparkles, ArrowUpLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getNotifications, markAllRead } from "@/lib/api/notifications";
import { isApiError } from "@/lib/api/errors";
import { NotificationItem } from "./notification-item";

interface NotificationPanelProps {
  onNavigate?: () => void;
  unreadCount?: number;
}

/**
 * §23 — dropdown panel for the notification bell.
 * Fetches the 8 most recent notifications client-side and lists them.
 * "Mark all as read" invalidates the shared ['notifications'] queries so
 * the bell's unread badge and the full page refresh together.
 */
export function NotificationPanel({
  onNavigate,
  unreadCount = 0,
}: NotificationPanelProps) {
  const t = useTranslations("account.notifications");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", "panel"],
    queryFn: () => getNotifications({ limit: 8 }),
  });

  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
    onError: (err) => {
      if (isApiError(err)) {
        console.error(err.message);
      }
    },
  });

  const items = (data?.items ?? []).slice(0, 8);
  const unreadInList = items.filter((item) => !item.isRead).length;
  const effectiveUnread = Math.max(unreadCount, unreadInList);

  return (
    <div className="flex flex-col">
      {/* Ambient glowing accent line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 bg-muted/20 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bell className="size-3.5" />
          </div>
          <span className="text-sm font-bold text-foreground">{t("title")}</span>
          {effectiveUnread > 0 && (
            <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
              {t("newBadge", { count: effectiveUnread })}
            </span>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending || effectiveUnread === 0}
          className="h-7 gap-1.5 px-2 text-xs text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-40"
          title={t("markAllRead")}
        >
          {markAllMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin text-primary" />
          ) : (
            <CheckCheck className="size-3.5" />
          )}
          <span className="text-[11px] font-medium">{t("markAllRead")}</span>
        </Button>
      </div>

      {/* Notifications List — Latest 8 items with hidden scrollbar for a clean seamless UI */}
      <div className="max-h-[390px] overflow-y-auto divide-y divide-border/30 overscroll-contain no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {isLoading ? (
          <div className="flex flex-col gap-1 p-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-3 p-2.5">
                <div className="size-8 shrink-0 animate-pulse rounded-xl bg-muted/70" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted/70" />
                  <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted/50" />
                </div>
              </div>
            ))}
          </div>
        ) : data && items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
            <div className="mb-2.5 flex size-12 items-center justify-center rounded-2xl bg-muted/50 text-muted-foreground ring-1 ring-border/50">
              <Sparkles className="size-5 text-primary/80" />
            </div>
            <p className="text-sm font-semibold text-foreground">{t("emptyTitle")}</p>
            <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        ) : data ? (
          items.map((n) => (
            <NotificationItem
              key={n.id}
              notification={n}
              onNavigate={onNavigate}
            />
          ))
        ) : null}
      </div>

      {/* Footer link to full notifications center */}
      <div className="border-t border-border/50 bg-muted/15 p-2 text-center">
        <Link
          href="/profile/notifications"
          onClick={onNavigate}
          className="group inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
        >
          <span>{t("viewAll")}</span>
          <ArrowUpLeft className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:rotate-0 rtl:group-hover:-translate-x-0.5 ltr:rotate-90" />
        </Link>
      </div>
    </div>
  );
}
