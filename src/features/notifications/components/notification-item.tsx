"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";

import { markRead } from "@/lib/api/notifications";
import { formatDate } from "@/lib/utils/format-date";
import { getNotificationHref } from "../utils/notification-nav";
import { cn } from "@/lib/utils";
import type { NotificationView } from "@/types/api/notification";

interface NotificationItemProps {
  notification: NotificationView;
  onNavigate?: () => void;
}

/**
 * §23 — single notification row.
 *
 * Click behaviour:
 *   1. If unread, fires PATCH /notifications/:id/read (optimistic marking).
 *   2. Resolves href via getNotificationHref type-switch.
 *   3. Calls onNavigate (closes popover) then navigates if href exists.
 *
 * Unmapped types (ARTICLE_APPROVED, SYSTEM) mark-as-read and do nothing
 * else — no crash, no broken navigation (§23 fallback contract).
 */
export function NotificationItem({
  notification,
  onNavigate,
}: NotificationItemProps) {
  const t = useTranslations("account.notifications");
  const locale = useLocale() as "ar" | "en";
  const router = useRouter();
  const queryClient = useQueryClient();

  const readMutation = useMutation({
    mutationFn: () => markRead(notification.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
  });

  function handleClick() {
    if (!notification.isRead) readMutation.mutate();
    onNavigate?.();
    const href = getNotificationHref(notification);
    if (href) router.push(href);
  }

  const typeLabel = t(`types.${notification.type}`) as string;

  return (
    <button
      onClick={handleClick}
      className={cn(
        "flex w-full flex-col gap-1 border-b border-border/40 p-3 text-start transition-colors last:border-b-0 hover:bg-accent/30",
        !notification.isRead && "bg-primary/[0.04]",
      )}
    >
      <div className="flex items-start gap-2">
        {!notification.isRead && (
          <span
            className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
            aria-hidden
          />
        )}
        <p
          className={cn(
            "text-sm leading-snug",
            notification.isRead
              ? "font-medium text-muted-foreground"
              : "font-semibold text-foreground",
          )}
        >
          {typeLabel}
        </p>
      </div>
      <time className="text-xs text-muted-foreground">
        {formatDate(notification.createdAt, locale)}
      </time>
    </button>
  );
}
