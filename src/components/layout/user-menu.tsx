"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Bell,
  BookOpen,
  Bookmark,
  LogOut,
  Settings,
  User,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useRouter } from "@/i18n/navigation";
import { getUnreadCount } from "@/lib/api/notifications";
import { logout } from "@/lib/api/auth";
import { useSession } from "@/providers/session-provider";

function getInitial(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? name.trim();
  return (first.charAt(0) || "؟").toLocaleUpperCase();
}

/**
 * Old Rawaya Domyat Profile Pic Dropdown redesign.
 * Shows user avatar pill trigger, sleek user header with name/email,
 * live unread badge, quick access items, and logout action.
 */
export function UserMenu() {
  const t = useTranslations("common");
  const locale = useLocale();
  const { user, refetch } = useSession();
  const router = useRouter();

  const unreadQuery = useQuery({
    queryKey: ["unread-count"],
    queryFn: getUnreadCount,
    enabled: Boolean(user),
    select: (data) => data.count,
    refetchInterval: 60_000,
    retry: false,
  });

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

  const items: {
    href: string;
    label: string;
    icon: LucideIcon;
    show?: boolean;
    badge?: number;
  }[] = [
    { href: "/profile", label: t("nav.profile"), icon: User },
    {
      href: "/studio/articles",
      label: t("nav.myArticles"),
      icon: BookOpen,
      show: user.role !== "USER",
    },
    { href: "/profile/bookmarks", label: t("nav.bookmarks"), icon: Bookmark },
    {
      href: "/profile/notifications",
      label: t("nav.notifications"),
      icon: Bell,
      badge: unreadCount,
    },
    { href: "/profile/security", label: t("nav.security"), icon: Settings },
  ];

  return (
    <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={user.name}
          aria-label={t("nav.profile")}
          className="shrink-0 size-9 rounded-full bg-primary/10 border border-primary/20 items-center justify-center hover:bg-primary/20 transition-all duration-200 hover:scale-105 active:scale-95 flex outline-none overflow-hidden relative cursor-pointer"
        >
          <Avatar className="size-9 border-0">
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
        sideOffset={8}
        className="w-60 p-1.5 rounded-2xl shadow-xl border bg-popover/95 backdrop-blur-md"
      >
        <DropdownMenuLabel className="font-normal px-3 py-2.5">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none text-foreground truncate">
              {user.name}
            </p>
            <p
              className="text-xs leading-none text-muted-foreground truncate"
              dir="ltr"
              translate="no"
            >
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1 bg-border/60" />

        <div className="flex flex-col gap-0.5 py-1">
          {items
            .filter((item) => item.show !== false)
            .map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenuItem key={item.href} asChild>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2.5 cursor-pointer font-medium rounded-xl px-3 py-2 text-sm text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Icon className="size-4 text-muted-foreground shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span
                        aria-label={t("nav.unreadCount", { count: item.badge })}
                        className="ms-auto flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground"
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                </DropdownMenuItem>
              );
            })}
        </div>

        <DropdownMenuSeparator className="my-1 bg-border/60" />

        <DropdownMenuItem
          variant="destructive"
          onSelect={() => logoutMutation.mutate()}
          className="flex items-center gap-2.5 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive font-medium rounded-xl px-3 py-2 text-sm"
        >
          <LogOut className="size-4 shrink-0" aria-hidden />
          <span>{t("nav.logout")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}