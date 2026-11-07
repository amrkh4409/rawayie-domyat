"use client";

import { useMutation } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  LayoutDashboard,
  LogOut,
  PenTool,
  Shield,
  User,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useRouter } from "@/i18n/navigation";
import { logout } from "@/lib/api/auth";
import { useUnreadCount } from "@/features/notifications/hooks/use-unread-count";
import { useSession } from "@/providers/session-provider";

function getInitial(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? name.trim();
  return (first.charAt(0) || "؟").toLocaleUpperCase();
}

/**
 * Profile Picture Mega Menu Dropdown.
 * Styled after the theme's articles mega menu:
 * - Rich single-column cards with icon containers, titles, subtitles & hover arrows
 * - Glassmorphic high-depth container matching theme styling
 * - Minimal clean user header with name, email & role badge
 * - Role-aware shortcuts (Admin Dashboard, Studio)
 * - Full-width destructive footer for logout
 */
export function UserMenu() {
  const t = useTranslations("common");
  const locale = useLocale();
  const { user, refetch } = useSession();
  const router = useRouter();

  // Shared hook with NotificationBell
  const unreadQuery = useUnreadCount();

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      refetch();
      router.push("/");
    },
  });

  if (!user) {
    return (
      <Link
        href="/login"
        className="hidden shrink-0 items-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex md:px-5"
      >
        {t("nav.login")}
      </Link>
    );
  }

  const unreadCount = unreadQuery.data ?? 0;
  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  const isStaff = user.role === "AUTHOR" || user.role === "EDITOR" || isAdmin;

  interface MenuItem {
    href: string;
    label: string;
    description: string;
    icon: LucideIcon;
    show?: boolean;
    badge?: number;
  }

  const items: MenuItem[] = [
    {
      href: "/profile",
      label: t("nav.profile"),
      description: t("nav.profileDesc"),
      icon: User,
    },
    {
      href: "/admin/dashboard",
      label: t("nav.dashboard"),
      description: t("nav.dashboardDesc"),
      icon: LayoutDashboard,
      show: isAdmin,
    },
    {
      href: "/studio",
      label: t("nav.myArticles"),
      description: t("nav.studioDesc"),
      icon: PenTool,
      show: isStaff && !isAdmin,
    },
    {
      href: "/profile/bookmarks",
      label: t("nav.bookmarks"),
      description: t("nav.bookmarksDesc"),
      icon: Bookmark,
    },
    {
      href: "/profile/notifications",
      label: t("nav.notifications"),
      description: t("nav.notificationsDesc"),
      icon: Bell,
      badge: unreadCount,
    },
    {
      href: "/profile/security",
      label: t("nav.security"),
      description: t("nav.securityDesc"),
      icon: Shield,
    },
  ];

  return (
    <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={user.name}
          aria-label={t("nav.profile")}
          className="group shrink-0 size-9.5 rounded-full bg-primary/10 border border-primary/20 hover:border-primary/40 items-center justify-center hover:bg-primary/20 transition-all duration-200 hover:scale-105 active:scale-95 flex outline-none overflow-hidden relative cursor-pointer ring-offset-background focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <Avatar className="size-9.5 border-0">
            {user.avatarUrl ? (
              <AvatarImage
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            ) : null}
            <AvatarFallback className="bg-transparent text-sm font-bold text-primary">
              {getInitial(user.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[min(350px,calc(100vw-2rem))] rounded-3xl border border-border/80 dark:border-white/15 bg-card/95 dark:bg-[#0c1017]/95 text-foreground dark:text-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.75)] backdrop-blur-3xl backdrop-saturate-150 ring-1 ring-black/5 dark:ring-white/10 p-2.5 z-50 animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
      >
        {/* Minimal clean user header with name, email & role badge */}
        <div className="px-2 pt-1.5 pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight text-foreground truncate">
                {user.name}
              </p>
              <p
                className="text-xs text-muted-foreground truncate font-mono mt-0.5"
                dir="ltr"
                translate="no"
              >
                {user.email}
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide border border-primary/25 bg-primary/10 text-primary">
              <Shield className="size-3" />
              <span>{t(`role.${user.role}`)}</span>
            </span>
          </div>
        </div>

        {/* Section tracking label */}
        <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/80 dark:text-slate-400">
          {t("nav.account")}
        </p>

        {/* Rich cards matching mega menu style */}
        <div className="flex flex-col gap-1.5">
          {items
            .filter((item) => item.show !== false)
            .map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenuItem
                  key={item.href}
                  asChild
                  className="p-0 focus:bg-transparent cursor-pointer"
                >
                  <Link
                    href={item.href}
                    className="group/item relative flex items-center gap-3 rounded-2xl p-2.5 border border-border/40 dark:border-white/10 bg-background/50 dark:bg-white/[0.03] backdrop-blur-sm hover:border-primary/25 hover:bg-primary/[0.07] dark:hover:border-white/20 dark:hover:bg-white/[0.08] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <div className="flex size-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary group-hover/item:border-primary/40 group-hover/item:bg-primary group-hover/item:text-white transition-all shrink-0">
                      <Icon className="size-4" aria-hidden />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-foreground group-hover/item:text-primary transition-colors">
                          {item.label}
                        </span>
                        {item.badge ? (
                          <span
                            aria-label={t("nav.unreadCount", { count: item.badge })}
                            className="ms-auto flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shrink-0"
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      {item.description ? (
                        <span className="line-clamp-1 text-[11px] text-muted-foreground leading-snug group-hover/item:text-foreground/80 transition-colors">
                          {item.description}
                        </span>
                      ) : null}
                    </div>
                    <ArrowUpRight
                      className="size-3.5 shrink-0 -translate-x-1 translate-y-1 text-primary opacity-0 transition-all duration-200 group-hover/item:translate-x-0 group-hover/item:translate-y-0 group-hover/item:opacity-100 rtl:-scale-x-100 rtl:translate-x-1"
                      aria-hidden
                    />
                  </Link>
                </DropdownMenuItem>
              );
            })}
        </div>

        {/* Footer with full-width logout button */}
        <div className="mt-2 pt-2 border-t border-border/60 dark:border-white/10">
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => logoutMutation.mutate()}
            className="group/foot flex items-center justify-between w-full gap-2.5 cursor-pointer font-medium rounded-xl px-3 py-2 text-xs text-destructive hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive transition-colors outline-none"
          >
            <div className="flex items-center gap-2">
              <LogOut
                className="size-4 shrink-0 transition-transform duration-200 group-hover/foot:-translate-x-0.5 rtl:group-hover/foot:translate-x-0.5"
                aria-hidden
              />
              <span className="font-semibold">{t("nav.logout")}</span>
            </div>
            {logoutMutation.isPending && (
              <span className="text-[10px] text-muted-foreground animate-pulse">...</span>
            )}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
