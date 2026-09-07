"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getNotifications, markAllRead } from "@/lib/api/notifications";
import { isApiError } from "@/lib/api/errors";
import { NotificationItem } from "./notification-item";
import { EmptyState } from "@/components/shared/empty-state";

interface NotificationPanelProps {
  onNavigate?: () => void;
}

/**
 * §23 — dropdown panel for the notification bell.
 * Fetches the 8 most recent notifications client-side and lists them.
 * "Mark all as read" invalidates the shared ['notifications'] queries so
 * the bell's unread badge and the full page refresh together.
 */
export function NotificationPanel({ onNavigate }: NotificationPanelProps) {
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
    },
    onError: (err) => {
      if (isApiError(err)) {
        console.error(err.message);
      }
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between border-b border-border/40 px-4 py-3">
        <span className="text-sm font-semibold text-foreground">{t("title")}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending}
          className="gap-1.5 text-xs text-muted-foreground hover:text-primary"
        >
          {markAllMutation.isPending ? "…" : t("markAllRead")}
        </Button>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            <div className="h-12 animate-pulse rounded-xl bg-border/40" />
            <div className="h-12 animate-pulse rounded-xl bg-border/40" />
            <div className="h-12 animate-pulse rounded-xl bg-border/40" />
          </div>
        ) : data && data.items.length === 0 ? (
          <div className="p-4">
            <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
          </div>
        ) : data ? (
          data.items.map((n) => (
            <NotificationItem key={n.id} notification={n} onNavigate={onNavigate} />
          ))
        ) : null}
      </div>

      <div className="border-t border-border/40 p-2 text-center">
        <Link
          href="/notifications"
          onClick={onNavigate}
          className="text-xs font-medium text-primary hover:underline"
        >
          {t("title")}
        </Link>
      </div>
    </div>
  );
}
