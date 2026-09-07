"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowUpLeft,
  BadgeCheck,
  Bell,
  Check,
  Loader2,
  MessageSquare,
  Newspaper,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import type { NotificationView } from "@/types/api/notification";
import type { NotificationType } from "@/types/api/enums";
import { Link, useRouter } from "@/i18n/navigation";
import { formatRelativeTime, formatDate } from "@/lib/utils/format-date";
import { getNotificationHref } from "../utils/notification-nav";
import { cn } from "@/lib/utils";

export interface NotificationCardProps {
  notification: NotificationView;
  locale: "ar" | "en";
  onMarkRead?: (id: string) => void;
  isMarkingRead?: boolean;
}

const TYPE_ICONS: Record<NotificationType, { icon: LucideIcon; color: string; bg: string }> = {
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

export function NotificationCard({
  notification,
  locale,
  onMarkRead,
  isMarkingRead = false,
}: NotificationCardProps) {
  const t = useTranslations("account.notifications");
  const router = useRouter();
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
      : typeof payload.commentAuthorName === "string" && payload.commentAuthorName.trim()
        ? payload.commentAuthorName.trim()
        : typeof payload.userName === "string" && payload.userName.trim()
          ? payload.userName.trim()
          : typeof payload.author === "object" &&
              payload.author &&
              "name" in payload.author &&
              typeof (payload.author as { name?: string }).name === "string"
            ? (payload.author as { name?: string }).name?.trim()
            : null;

  const relativeTime = formatRelativeTime(notification.createdAt, locale);
  const fullDate = formatDate(notification.createdAt, locale);

  const handleCardClick = (e: React.MouseEvent) => {
    // If clicking on an action button or link directly, don't duplicate navigation
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) return;

    if (!notification.isRead && onMarkRead) {
      onMarkRead(notification.id);
    }
    if (href) {
      router.push(href);
    }
  };

  const typeLabel =
    notification.type === "COMMENT_REPLY" && authorName
      ? t("types.COMMENT_REPLY_WITH_AUTHOR", { author: authorName })
      : t(`types.${notification.type}`);

  return (
    <article
      onClick={handleCardClick}
      className={cn(
        "group relative flex items-start gap-3 sm:gap-4 rounded-xl border p-3.5 sm:p-4 transition-all duration-200",
        notification.isRead
          ? "bg-card/60 border-border/50 hover:bg-card hover:border-border"
          : "bg-primary/[0.03] border-primary/25 hover:border-primary/40 hover:bg-primary/[0.05]",
        href && "cursor-pointer"
      )}
      aria-label={typeLabel}
    >
      {/* Unread Indicator Dot */}
      <div className="pt-2 shrink-0">
        {!notification.isRead ? (
          <span
            className="block size-2 rounded-full bg-primary shrink-0 ring-4 ring-primary/15"
            aria-hidden="true"
          />
        ) : (
          <span className="block size-2 shrink-0 opacity-0" aria-hidden="true" />
        )}
      </div>

      {/* Type Icon */}
      <div
        className={cn(
          "size-9 sm:size-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
          visual.bg
        )}
        aria-hidden="true"
      >
        <Icon className={cn("size-4.5 sm:size-5", visual.color)} />
      </div>

      {/* Main Content: Message, Details, Date */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <p
            className={cn(
              "text-sm leading-snug tracking-tight",
              notification.isRead
                ? "font-medium text-foreground/80"
                : "font-bold text-foreground"
            )}
          >
            <span>{typeLabel}</span>
            {articleTitle ? (
              <span className="text-foreground/90 font-semibold ms-1.5">
                «{articleTitle}»
              </span>
            ) : null}
          </p>

          {/* Time */}
          <time
            dateTime={notification.createdAt}
            title={fullDate}
            className="shrink-0 text-[11px] sm:text-xs text-muted-foreground font-normal"
          >
            {relativeTime}
          </time>
        </div>

        {/* Rejection reason (if present) */}
        {reason && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
            <span className="font-bold me-1">{t("actions.rejectionReason")}</span>
            <span>{reason}</span>
          </p>
        )}

        {/* Direct Link when href exists */}
        {href ? (
          <div className="pt-0.5">
            <Link
              href={href}
              onClick={() => {
                if (!notification.isRead && onMarkRead) {
                  onMarkRead(notification.id);
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline group/link"
            >
              <span>{notification.type.startsWith("COMMENT") ? t("actions.viewComment") : t("actions.viewArticle")}</span>
              <ArrowUpLeft className="size-3 rtl:rotate-0 ltr:rotate-90 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
            </Link>
          </div>
        ) : null}
      </div>

      {/* Mark As Read Single Action (Unread only) */}
      {!notification.isRead && onMarkRead ? (
        <button
          type="button"
          disabled={isMarkingRead}
          onClick={(e) => {
            e.stopPropagation();
            onMarkRead(notification.id);
          }}
          className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-all shrink-0 cursor-pointer disabled:opacity-50"
          title={t("markRead")}
          aria-label={t("markRead")}
        >
          {isMarkingRead ? (
            <Loader2 className="size-3.5 animate-spin text-primary" />
          ) : (
            <Check className="size-4" />
          )}
        </button>
      ) : null}
    </article>
  );
}
