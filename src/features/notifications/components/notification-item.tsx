"use client";

import React from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpLeft,
  BadgeCheck,
  Bell,
  Check,
  Clock,
  Loader2,
  MessageSquare,
  Newspaper,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import { markRead } from "@/lib/api/notifications";
import { formatDate, formatRelativeTime } from "@/lib/utils/format-date";
import { getNotificationHref } from "../utils/notification-nav";
import { cn } from "@/lib/utils";
import type { NotificationView } from "@/types/api/notification";
import type { NotificationType } from "@/types/api/enums";

interface NotificationItemProps {
  notification: NotificationView;
  onNavigate?: () => void;
}

const TYPE_ICONS: Record<
  NotificationType,
  { icon: LucideIcon; color: string; bg: string }
> = {
  ARTICLE_PUBLISHED: {
    icon: Newspaper,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
  },
  ARTICLE_APPROVED: {
    icon: BadgeCheck,
    color: "text-primary",
    bg: "bg-primary/10",
  },
  ARTICLE_REJECTED: {
    icon: AlertTriangle,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10 dark:bg-rose-500/20",
  },
  COMMENT_REPLY: {
    icon: MessageSquare,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10 dark:bg-sky-500/20",
  },
  COMMENT_MODERATED: {
    icon: ShieldCheck,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10 dark:bg-amber-500/20",
  },
  COMMENT_REJECTED: {
    icon: XCircle,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10 dark:bg-rose-500/20",
  },
  SYSTEM: {
    icon: Bell,
    color: "text-muted-foreground",
    bg: "bg-muted/80",
  },
};

/**
 * §23 — single notification row in dropdown.
 *
 * Click behaviour:
 *   1. If unread, fires PATCH /notifications/:id/read (optimistic marking).
 *   2. Resolves href via getNotificationHref type-switch.
 *   3. Calls onNavigate (closes popover) then navigates if href exists.
 */
export function NotificationItem({
  notification,
  onNavigate,
}: NotificationItemProps) {
  const t = useTranslations("account.notifications");
  const locale = useLocale() as "ar" | "en";
  const router = useRouter();
  const queryClient = useQueryClient();

  const visual = TYPE_ICONS[notification.type] ?? TYPE_ICONS.SYSTEM;
  const Icon = visual.icon;
  const href = getNotificationHref(notification);

  const payload = notification.payload || {};
  const reason = typeof payload.reason === "string" ? payload.reason : null;
  const articleTitle = typeof payload.title === "string" ? payload.title : null;

  // Resolve author name for replies
  const authorName =
    typeof payload.authorName === "string" && payload.authorName.trim()
      ? payload.authorName.trim()
      : typeof payload.commentAuthorName === "string" &&
          payload.commentAuthorName.trim()
        ? payload.commentAuthorName.trim()
        : typeof payload.userName === "string" && payload.userName.trim()
          ? payload.userName.trim()
          : typeof payload.author === "object" &&
              payload.author &&
              "name" in payload.author &&
              typeof (payload.author as { name?: string }).name === "string"
            ? (payload.author as { name?: string }).name?.trim()
            : null;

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
    if (href) router.push(href);
  }

  const typeLabel =
    notification.type === "COMMENT_REPLY" && authorName
      ? t("types.COMMENT_REPLY_WITH_AUTHOR", { author: authorName })
      : t(`types.${notification.type}`);

  const relativeTime = formatRelativeTime(notification.createdAt, locale);
  const fullDate = formatDate(notification.createdAt, locale);

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      className={cn(
        "group relative flex items-start gap-3 p-3.5 text-start transition-all cursor-pointer focus:outline-none focus-visible:bg-accent/40",
        notification.isRead
          ? "hover:bg-muted/40 text-muted-foreground"
          : "bg-primary/[0.03] hover:bg-primary/[0.06] text-foreground"
      )}
      aria-label={typeLabel}
    >
      {/* Unread indicator dot */}
      <div className="pt-2 shrink-0">
        {!notification.isRead ? (
          <span
            className="block size-2 rounded-full bg-primary ring-4 ring-primary/20 shrink-0"
            aria-hidden="true"
          />
        ) : (
          <span className="block size-2 shrink-0 opacity-0" aria-hidden="true" />
        )}
      </div>

      {/* Category Icon */}
      <div
        className={cn(
          "size-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
          visual.bg
        )}
        aria-hidden="true"
      >
        <Icon className={cn("size-4", visual.color)} />
      </div>

      {/* Text details */}
      <div className="min-w-0 flex-1 space-y-1">
        <p
          className={cn(
            "text-xs sm:text-[13px] leading-snug tracking-tight",
            notification.isRead
              ? "font-medium text-foreground/85"
              : "font-bold text-foreground"
          )}
        >
          <span>{typeLabel}</span>
        </p>

        {/* Article title snippet if available */}
        {articleTitle ? (
          <p className="text-[11px] text-foreground/75 font-medium line-clamp-1">
            «{articleTitle}»
          </p>
        ) : null}

        {/* Rejection reason if available */}
        {reason ? (
          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium line-clamp-1">
            <span className="font-bold me-1">{t("actions.rejectionReason")}</span>
            <span>{reason}</span>
          </p>
        ) : null}

        {/* Metadata & direct link teaser */}
        <div className="flex items-center justify-between pt-0.5">
          <time
            dateTime={notification.createdAt}
            title={fullDate}
            className="text-[10px] text-muted-foreground flex items-center gap-1 font-normal"
          >
            <Clock className="size-2.5 opacity-70" />
            <span>{relativeTime}</span>
          </time>

          {href ? (
            <span className="text-[10px] font-semibold text-primary inline-flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <span>
                {notification.type.startsWith("COMMENT")
                  ? t("actions.viewComment")
                  : t("actions.viewArticle")}
              </span>
              <ArrowUpLeft className="size-2.5 rtl:rotate-0 ltr:rotate-90" />
            </span>
          ) : null}
        </div>
      </div>

      {/* Inline Quick Mark Read Button for unread notifications */}
      {!notification.isRead && (
        <button
          type="button"
          disabled={readMutation.isPending}
          onClick={(e) => {
            e.stopPropagation();
            readMutation.mutate();
          }}
          className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
          title={t("markRead")}
          aria-label={t("markRead")}
        >
          {readMutation.isPending ? (
            <Loader2 className="size-3 animate-spin text-primary" />
          ) : (
            <Check className="size-3.5" />
          )}
        </button>
      )}
    </div>
  );
}
