"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  FileText,
  Filter,
  Inbox,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type { NotificationView } from "@/types/api/notification";
import { markAllRead, markRead } from "@/lib/api/notifications";
import { isApiError } from "@/lib/api/errors";
import { NotificationCard } from "./notification-card";
import { Pagination } from "@/components/shared/pagination";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type NotificationFilterTab =
  | "all"
  | "unread"
  | "articles"
  | "comments"
  | "system";

export interface NotificationsManagerProps {
  initialItems: NotificationView[];
  initialUnreadCount: number;
  initialTotal: number;
  page: number;
  totalPages: number;
  locale: "ar" | "en";
}

export function NotificationsManager({
  initialItems,
  initialUnreadCount,
  initialTotal,
  page,
  totalPages,
  locale,
}: NotificationsManagerProps) {
  const t = useTranslations("account.notifications");
  const queryClient = useQueryClient();
  const [, startTransition] = useTransition();

  // Local state for instant optimistic updates
  const [items, setItems] = useState<NotificationView[]>(initialItems);
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount);
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingReadIds, setPendingReadIds] = useState<Record<string, boolean>>({});

  // Single item Mark Read mutation
  const markReadMutation = useMutation({
    mutationFn: markRead,
    onMutate: async (id: string) => {
      setPendingReadIds((prev) => ({ ...prev, [id]: true }));
      // Optimistically update local item
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
    onError: (err, id) => {
      // Revert if error
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: false } : item))
      );
      setUnreadCount((prev) => prev + 1);
      toast.error(isApiError(err) ? err.message : t("markReadFailed"));
    },
    onSettled: (_data, _error, id) => {
      setPendingReadIds((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    },
  });

  // Bulk Mark All Read mutation
  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onMutate: () => {
      // Optimistically mark all current items as read
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    },
    onSuccess: () => {
      toast.success(t("markedAll"));
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
    onError: (err) => {
      // Re-sync with server state on error
      setItems(initialItems);
      setUnreadCount(initialUnreadCount);
      toast.error(isApiError(err) ? err.message : t("markAllFailed"));
    },
  });

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id);
  };

  // Compute tab counts
  const counts = useMemo(() => {
    return {
      all: items.length,
      unread: items.filter((item) => !item.isRead).length,
      articles: items.filter((item) => item.type.startsWith("ARTICLE_")).length,
      comments: items.filter((item) => item.type.startsWith("COMMENT_")).length,
      system: items.filter((item) => item.type === "SYSTEM").length,
    };
  }, [items]);

  // Filter items by active tab and search query
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Tab filter
      if (activeTab === "unread" && item.isRead) return false;
      if (activeTab === "articles" && !item.type.startsWith("ARTICLE_")) return false;
      if (activeTab === "comments" && !item.type.startsWith("COMMENT_")) return false;
      if (activeTab === "system" && item.type !== "SYSTEM") return false;

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const typeLabel = (t(`types.${item.type}`) as string).toLowerCase();
        const title = (item.payload?.title as string | undefined)?.toLowerCase() || "";
        const slug = (item.payload?.slug as string | undefined)?.toLowerCase() || "";
        const reason = (item.payload?.reason as string | undefined)?.toLowerCase() || "";

        return (
          typeLabel.includes(q) ||
          title.includes(q) ||
          slug.includes(q) ||
          reason.includes(q)
        );
      }

      return true;
    });
  }, [items, activeTab, searchQuery, t]);

  const tabs: { key: NotificationFilterTab; label: string; icon: React.ComponentType<{ className?: string }>; count: number }[] = [
    { key: "all", label: t("tabs.all"), icon: Inbox, count: counts.all },
    { key: "unread", label: t("tabs.unread"), icon: Bell, count: counts.unread },
    { key: "articles", label: t("tabs.articles"), icon: FileText, count: counts.articles },
    { key: "comments", label: t("tabs.comments"), icon: MessageSquare, count: counts.comments },
  ];

  if (counts.system > 0) {
    tabs.push({ key: "system", label: t("tabs.system"), icon: Sparkles, count: counts.system });
  }

  return (
    <div className="space-y-6">
      {/* ── HEADER & STATS ─────────────────────────────────────────── */}
      <FadeInUp className="space-y-4">
        {/* Main Header Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border/50">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="size-3.5" />
              <span>{t("badge")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
              <span>{t("title")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              {t("description")}
            </p>
          </div>

          {/* Quick Action: Mark All Read */}
          {unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="self-start sm:self-center gap-2 rounded-xl border-primary/30 text-primary hover:bg-primary/10 hover:text-primary font-bold shadow-2xs cursor-pointer"
            >
              {markAllMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCheck className="size-4" />
              )}
              <span>{t("markAllRead")}</span>
            </Button>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="size-4" />
              <span>{t("stats.allRead")}</span>
            </div>
          )}
        </div>

        {/* Dynamic Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {/* Total Notifications Card */}
          <div className="flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-2xs">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Inbox className="size-4.5" />
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="text-[11px] text-muted-foreground font-medium truncate">
                {t("stats.total")}
              </span>
              <span className="text-base sm:text-lg font-black text-foreground">
                {initialTotal || items.length}
              </span>
            </div>
          </div>

          {/* Unread Alerts Card */}
          <div className="flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-2xs">
            <div
              className={cn(
                "size-9 rounded-xl flex items-center justify-center shrink-0",
                unreadCount > 0
                  ? "bg-primary/15 text-primary"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Bell className="size-4.5" />
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="text-[11px] text-muted-foreground font-medium truncate">
                {t("stats.unread")}
              </span>
              <span
                className={cn(
                  "text-base sm:text-lg font-black",
                  unreadCount > 0 ? "text-primary" : "text-muted-foreground"
                )}
              >
                {unreadCount}
              </span>
            </div>
          </div>

          {/* Articles & Comments Quick Counter (Visible on sm+) */}
          <div className="hidden sm:flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-2xs col-span-2 sm:col-span-1">
            <div className="size-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <MessageSquare className="size-4.5" />
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="text-[11px] text-muted-foreground font-medium truncate">
                {t("tabs.comments")} / {t("tabs.articles")}
              </span>
              <span className="text-base sm:text-lg font-black text-foreground">
                {counts.comments} / {counts.articles}
              </span>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── FILTER TABS & SEARCH BAR ─────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label={t("title")}
            className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none [touch-action:manipulation]"
          >
            {tabs.map((tab) => {
              const TabIcon = tab.icon;
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    startTransition(() => {
                      setActiveTab(tab.key);
                    });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card/70 border-border/60 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <TabIcon className="size-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "ms-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold",
                      isSelected
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Filter Input */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="ps-9 pe-8 h-9 text-xs rounded-xl bg-card/70 border-border/60 focus-visible:ring-primary/30"
              aria-label={t("searchPlaceholder")}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── NOTIFICATIONS LIST ───────────────────────────────────────── */}
      {items.length === 0 ? (
        /* Empty State (No notifications at all) */
        <FadeInUp className="py-12 px-4 rounded-3xl border border-dashed border-border/80 bg-card/40 text-center flex flex-col items-center justify-center">
          <div className="size-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-4 shadow-inner">
            <CheckCircle2 className="size-8" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">
            {t("emptyTitle")}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
            {t("emptyDescription")}
          </p>
        </FadeInUp>
      ) : filteredItems.length === 0 ? (
        /* Filtered Empty State (Filtered results empty) */
        <div className="py-12 px-4 rounded-3xl border border-dashed border-border/80 bg-card/40 text-center flex flex-col items-center justify-center">
          <div className="size-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mb-3">
            <Filter className="size-6" />
          </div>
          <h3 className="text-base font-bold text-foreground mb-1">
            {t("emptyFilteredTitle")}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mb-4">
            {t("emptyFilteredDescription")}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveTab("all");
              setSearchQuery("");
            }}
            className="rounded-xl text-xs"
          >
            عرض جميع الإشعارات
          </Button>
        </div>
      ) : (
        /* Render Notification Cards */
        <div className="space-y-4">
          <StaggerContainer
            selector=".notification-card-item"
            className="grid grid-cols-1 gap-3"
            stagger={0.03}
          >
            {filteredItems.map((notification) => (
              <div key={notification.id} className="notification-card-item opacity-0">
                <NotificationCard
                  notification={notification}
                  locale={locale}
                  onMarkRead={handleMarkRead}
                  isMarkingRead={Boolean(pendingReadIds[notification.id])}
                />
              </div>
            ))}
          </StaggerContainer>

          {/* Pagination */}
          {totalPages > 1 && (
            <FadeInUp className="pt-4 flex justify-center">
              <Pagination page={page} totalPages={totalPages} />
            </FadeInUp>
          )}
        </div>
      )}
    </div>
  );
}
