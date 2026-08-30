"use client";

import {
  Bell,
  Bookmark,
  BookOpen,
  LayoutDashboard,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { getUnreadCount } from "@/lib/api/notifications";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  requiresAuthor?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/profile", labelKey: "profile", icon: LayoutDashboard },
  { href: "/studio/articles", labelKey: "studio", icon: BookOpen, requiresAuthor: true },
  { href: "/profile/bookmarks", labelKey: "bookmarks", icon: Bookmark },
  { href: "/profile/notifications", labelKey: "notifications", icon: Bell },
  { href: "/profile/security", labelKey: "security", icon: Shield },
];

export function AccountAside() {
  const t = useTranslations("account.nav");
  const commonT = useTranslations("common.nav");
  const pathname = usePathname();
  const { user } = useSession();

  const unreadQuery = useQuery({
    queryKey: ["unread-count"],
    queryFn: getUnreadCount,
    enabled: Boolean(user),
    select: (data) => data.count,
    refetchInterval: 60_000,
    retry: false,
  });

  const unreadCount = unreadQuery.data ?? 0;

  return (
    <nav
      aria-label={t("label")}
      className="w-full max-w-full overflow-hidden rounded-2xl border border-border/50 bg-card/60 p-1.5 backdrop-blur-sm sm:p-2 lg:p-3"
    >
      <ul className="flex w-full items-center gap-1.5 overflow-x-auto p-1 scrollbar-none [touch-action:manipulation] lg:flex-col lg:items-stretch lg:overflow-visible lg:p-0">
        {NAV_ITEMS.map((item) => {
          if (item.requiresAuthor && user?.role === "USER") return null;

          const active =
            item.href === "/profile"
              ? pathname === "/profile"
              : pathname === item.href || pathname?.startsWith(item.href + "/");

          const Icon = item.icon;
          const label = item.labelKey === "studio" ? commonT("myArticles") : t(item.labelKey);

          return (
            <li key={item.href} className="shrink-0 lg:w-full">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:w-full lg:px-3.5 lg:py-2.5",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    active ? "text-primary-foreground" : "text-muted-foreground"
                  )}
                  aria-hidden
                />
                <span className="truncate">{label}</span>
                {item.href === "/profile/notifications" && unreadCount > 0 && (
                  <span
                    className={cn(
                      "ms-1.5 flex size-4 items-center justify-center rounded-full text-[9px] font-bold lg:ms-auto",
                      active
                        ? "bg-background text-primary"
                        : "bg-primary text-primary-foreground"
                    )}
                  >
                    {unreadCount}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}