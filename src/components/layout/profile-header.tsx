"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Bell,
  BookOpen,
  Bookmark,
  ChevronDown,
  FolderOpen,
  LogOut,
  Settings,
  User,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { logout } from "@/lib/api/auth";
import { getUnreadCount } from "@/lib/api/notifications";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

import { HeaderSearch } from "./header-search";
import { useHeaderCategories } from "./use-header-categories";

const PILL_CLASSES =
  "inline-flex h-9 w-max items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors [touch-action:manipulation] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function isActive(pathname: string, prefix: string): boolean {
  if (prefix === "/") return pathname === "/";
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

function getInitial(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? name.trim();
  return (first.charAt(0) || "؟").toLocaleUpperCase();
}

export function ProfileHeader() {
  const t = useTranslations("common");
  const siteT = useTranslations("site");
  const locale = useLocale();
  const pathname = usePathname();
  const { user, refetch } = useSession();
  const router = useRouter();
  const { categories } = useHeaderCategories();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearchOpen = (open: boolean) => {
    setSearchOpen(open);
    if (open) setMobileOpen(false);
  };
  const [articlesDropdownOpen, setArticlesDropdownOpen] = useState(false);
  const [mobileArticlesOpen, setMobileArticlesOpen] = useState(false);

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

  const unreadCount = unreadQuery.data ?? 0;

  const quickLinks: { href: string; label: string; icon: LucideIcon }[] = [
    { href: "/profile", label: t("nav.profile"), icon: User },
    { href: "/profile/bookmarks", label: t("nav.bookmarks"), icon: Bookmark },
    { href: "/profile/notifications", label: t("nav.notifications"), icon: Bell },
    { href: "/profile/security", label: t("nav.security"), icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 md:px-6">
        {/* Logo */}
        <Link
          href="/"
          aria-label={siteT("name")}
          className={cn(
            "flex shrink-0 items-center gap-2 font-heading font-bold tracking-tight transition-[width,font-size] duration-300 motion-reduce:transition-none",
            searchOpen ? "text-base sm:text-xl" : "text-lg sm:text-xl"
          )}
        >
          <BrandLogo
            size="md"
            alt=""
            className={cn(
              "transition-[width] duration-300 motion-reduce:transition-none",
              searchOpen ? "w-8 sm:w-10" : "w-10"
            )}
          />
          <span
            className={cn("hidden sm:inline", searchOpen && "hidden md:inline")}
            translate="no"
          >
            {siteT("name")}
          </span>
        </Link>

        {/* Center Desktop Navigation */}
        <nav
          aria-label={t("nav.label")}
          className={cn(
            "hidden flex-1 items-center justify-center",
            searchOpen ? "lg:hidden xl:flex" : "lg:flex"
          )}
        >
          <ul className="flex items-center gap-1">
            <li>
              <Link
                href="/"
                aria-current={isActive(pathname, "/") ? "page" : undefined}
                className={cn(
                  PILL_CLASSES,
                  isActive(pathname, "/")
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-accent"
                )}
              >
                {t("nav.home")}
              </Link>
            </li>

            <li
              className="relative"
              onMouseEnter={() => setArticlesDropdownOpen(true)}
              onMouseLeave={() => setArticlesDropdownOpen(false)}
            >
              <DropdownMenu
                open={articlesDropdownOpen}
                onOpenChange={setArticlesDropdownOpen}
                modal={false}
                dir={locale === "ar" ? "rtl" : "ltr"}
              >
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-current={isActive(pathname, "/articles") ? "page" : undefined}
                    className={cn(
                      PILL_CLASSES,
                      "group cursor-pointer",
                      articlesDropdownOpen || isActive(pathname, "/articles")
                        ? "bg-primary/10 text-primary"
                        : "text-foreground hover:bg-accent"
                    )}
                  >
                    {t("nav.articles")}
                    <ChevronDown
                      className={cn(
                        "size-4 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none",
                        articlesDropdownOpen && "rotate-180"
                      )}
                      aria-hidden
                    />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="start"
                  onMouseEnter={() => setArticlesDropdownOpen(true)}
                  onMouseLeave={() => setArticlesDropdownOpen(false)}
                  className="w-[min(440px,80vw)] p-3"
                >
                  <DropdownMenuLabel className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("nav.articles")}
                  </DropdownMenuLabel>

                  <ul className="grid grid-cols-1 gap-1">
                    {categories.map((category) => (
                      <li key={category.id}>
                        <Link
                          href={`/categories/${category.slug}`}
                          onClick={() => setArticlesDropdownOpen(false)}
                          className="group flex w-full items-center gap-3 rounded-xl p-3 leading-none select-none no-underline transition-colors duration-200 hover:bg-accent/80 hover:text-accent-foreground"
                        >
                          <span
                            className="grid size-5 shrink-0 place-items-center rounded-md bg-primary/5 transition-[background-color,transform] duration-300 group-hover:scale-110 group-hover:bg-primary/10"
                            aria-hidden
                          >
                            <span className="size-1.5 rounded-full bg-primary/30 transition-colors group-hover:bg-primary" />
                          </span>
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                              {category.name}
                            </span>
                            {category.description ? (
                              <span className="line-clamp-1 text-[11px] leading-tight text-muted-foreground/70 transition-colors group-hover:text-muted-foreground">
                                {category.description}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <DropdownMenuSeparator className="my-2" />

                  <div className="flex flex-col gap-0.5">
                    <Link
                      href="/articles"
                      onClick={() => setArticlesDropdownOpen(false)}
                      className="group flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent/60"
                    >
                      <BookOpen className="size-4" aria-hidden />
                      <span>{t("nav.articles")}</span>
                      <span className="ms-auto text-xs font-medium text-muted-foreground">
                        {t("viewAll")}
                      </span>
                    </Link>

                    <Link
                      href="/categories"
                      onClick={() => setArticlesDropdownOpen(false)}
                      className="group flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent/60"
                    >
                      <FolderOpen className="size-4" aria-hidden />
                      <span>{t("nav.categories")}</span>
                      <span className="ms-auto text-xs font-medium text-muted-foreground">
                        {t("viewAll")}
                      </span>
                    </Link>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          </ul>
        </nav>

        <div className="flex-1 lg:hidden" aria-hidden />

        {/* Right side controls */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          <HeaderSearch open={searchOpen} onOpenChange={handleSearchOpen} />
          <ThemeToggle />
          <LocaleSwitcher />

          {/* User Profile Avatar Dropdown */}
          {user ? (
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
                  {quickLinks.map((item) => {
                    const Icon = item.icon;
                    const isItemActive = pathname === item.href;
                    return (
                      <DropdownMenuItem key={item.href} asChild>
                        <Link
                          href={item.href}
                          className={cn(
                            "flex items-center gap-2.5 cursor-pointer font-medium rounded-xl px-3 py-2 text-sm transition-colors",
                            isItemActive
                              ? "bg-primary/10 text-primary"
                              : "text-foreground hover:bg-accent"
                          )}
                        >
                          <Icon className="size-4 text-muted-foreground shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {item.href === "/notifications" && unreadCount > 0 ? (
                            <span
                              aria-label={t("nav.unreadCount", { count: unreadCount })}
                              className="ms-auto flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground"
                            >
                              {unreadCount}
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
          ) : null}

          {/* Animated Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen((prev) => !prev);
              setSearchOpen(false);
            }}
            aria-label={mobileOpen ? t("nav.menu") : t("nav.menu")}
            aria-expanded={mobileOpen}
            className="lg:hidden shrink-0 flex flex-col justify-center items-center gap-[5px] p-2 rounded-lg hover:bg-accent transition-colors w-9 h-9 cursor-pointer"
          >
            <span
              className={cn(
                "block w-5 h-0.5 bg-foreground rounded-full transition-all duration-300",
                mobileOpen && "rotate-45 translate-y-[7px]"
              )}
            />
            <span
              className={cn(
                "block w-5 h-0.5 bg-foreground rounded-full transition-all duration-200",
                mobileOpen && "opacity-0"
              )}
            />
            <span
              className={cn(
                "block w-5 h-0.5 bg-foreground rounded-full transition-all duration-300",
                mobileOpen && "-rotate-45 -translate-y-[7px]"
              )}
            />
          </button>
        </div>
      </div>

      {/* Mobile Animated Dropdown */}
      <div
        className={cn(
          "lg:hidden overflow-hidden transition-all duration-300 ease-in-out border-t bg-background/95 backdrop-blur-md",
          mobileOpen ? "max-h-[85vh] overflow-y-auto opacity-100 shadow-xl" : "max-h-0 opacity-0 pointer-events-none"
        )}
        dir={locale === "ar" ? "rtl" : "ltr"}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors block text-foreground"
          >
            {t("nav.home")}
          </Link>

          <div>
            <button
              type="button"
              onClick={() => setMobileArticlesOpen((prev) => !prev)}
              aria-expanded={mobileArticlesOpen}
              className="w-full flex items-center justify-between text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors text-foreground"
            >
              <span>{t("nav.articles")}</span>
              <ChevronDown
                size={18}
                className={cn(
                  "transition-transform duration-200 text-muted-foreground",
                  mobileArticlesOpen && "rotate-180"
                )}
              />
            </button>

            <div
              className={cn(
                "overflow-hidden transition-all duration-200 ease-in-out bg-accent/30 rounded-xl mx-1",
                mobileArticlesOpen ? "max-h-[1000px] py-1 mb-1" : "max-h-0"
              )}
            >
              <div className="flex flex-col gap-0.5 py-1">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/categories/${category.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="text-sm py-2 px-4 text-muted-foreground hover:text-primary transition-colors flex flex-col items-start gap-0.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-primary/40" />
                      <span className="font-semibold text-foreground">{category.name}</span>
                    </div>
                  </Link>
                ))}
                <Link
                  href="/articles"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold py-2 px-4 text-primary hover:text-primary/80 transition-colors"
                >
                  {t("viewAll")} ({t("nav.articles")})
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-3 pb-1 flex flex-col gap-2 px-1 border-t border-border/40 mt-1">
            <div className="grid grid-cols-2 gap-2 my-1">
              {quickLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl bg-accent/60 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{link.label}</span>
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="w-full flex items-center justify-center gap-2 bg-destructive/10 text-destructive py-2.5 rounded-full text-sm font-semibold hover:bg-destructive/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>{t("nav.logout")}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
