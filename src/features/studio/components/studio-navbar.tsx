"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ExternalLink,
  FileText,
  Home,
  Images,
  LayoutDashboard,
  MapPin,
  Tags,
  Menu,
  PenTool,
  Plus,
  Shield,
  Sparkles,
} from "lucide-react";

import { Link, usePathname } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

export function StudioNavbar() {
  const t = useTranslations("studio.nav");
  const siteT = useTranslations("site");
  const pathname = usePathname();
  const locale = useLocale();
  const isRtl = locale === "ar";
  const { user } = useSession();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Route active checks
  const isOverview = pathname === "/studio";
  const isArticles = pathname.startsWith("/studio/articles") && !pathname.includes("/new");
  const isNewArticle = pathname === "/studio/articles/new";
  const isMedia = pathname.startsWith("/studio/media");
  const isPlaces = pathname.startsWith("/studio/places");
  const isPlaceCategories = pathname.startsWith("/studio/place-categories");

  const navTabs = [
    {
      href: "/studio",
      label: t("overview"),
      icon: LayoutDashboard,
      active: isOverview,
    },
    {
      href: "/studio/articles",
      label: t("articles"),
      icon: FileText,
      active: isArticles,
    },
    {
      href: "/studio/places",
      label: t("places"),
      icon: MapPin,
      active: isPlaces,
    },
    {
      href: "/studio/place-categories",
      label: t("placeCategories"),
      icon: Tags,
      active: isPlaceCategories,
    },
    {
      href: "/studio/media",
      label: t("media"),
      icon: Images,
      active: isMedia,
    },
  ];

  const isAdminOrEditor =
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  return (
    <>
      {/* ── TOP HEADER BAR ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 w-full border-b border-border/60 bg-card/85 backdrop-blur-md transition-colors">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Start / Left: Mobile Drawer Trigger + Brand */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile Menu Hamburger Trigger */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex lg:hidden size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/30 text-foreground hover:bg-accent transition-colors cursor-pointer"
              aria-label="قائمة الاستوديو"
            >
              <Menu className="size-4" />
            </button>

            {/* Studio Brand */}
            <Link
              href="/studio"
              className="group flex items-center gap-2 sm:gap-2.5 rounded-2xl transition-all"
            >
              <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-primary/80 text-primary-foreground shadow-xs transition-transform group-hover:scale-105">
                <PenTool className="size-3.5 sm:size-4" />
              </div>
              <div className="flex flex-col text-start">
                <span className="font-heading text-xs sm:text-base font-extrabold tracking-tight text-foreground">
                  {t("studio")}
                </span>
                <span className="hidden text-[10px] font-bold text-muted-foreground sm:inline-block">
                  روائع دمياط
                </span>
              </div>
            </Link>
          </div>

          {/* Center (Desktop only lg:): Central Navigation Tabs */}
          <nav
            aria-label="Studio sub-navigation desktop"
            className="hidden lg:flex items-center gap-1.5 p-1 text-xs font-semibold"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 transition-all whitespace-nowrap",
                    tab.active
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* End / Right: Primary Action + Controls (Theme, Locale, User) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* New Article Primary Button */}
            <Link
              href="/studio/articles/new"
              className={buttonVariants({
                size: "sm",
                className: cn(
                  "h-8 sm:h-9 px-2.5 sm:px-4 gap-1.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90 text-xs",
                  isNewArticle && "ring-2 ring-primary/40",
                ),
              })}
            >
              <Plus className="size-3.5" />
              <span className="hidden xs:inline">{t("newArticle")}</span>
              <span className="xs:hidden">جديد</span>
            </Link>

            <div className="hidden sm:block h-4 w-px bg-border/80" />

            {/* Theme & Locale Switchers */}
            <div className="hidden sm:flex items-center gap-1">
              <ThemeToggle />
              <LocaleSwitcher />
            </div>

            {/* User Profile Menu */}
            <UserMenu />
          </div>
        </div>
      </header>

      {/* ── MOBILE SLIDE-OUT DRAWER SHEET ──────────────────────────── */}
      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent
          side={isRtl ? "right" : "left"}
          className="w-72 max-w-[85vw] p-0 border-border bg-card flex flex-col justify-between"
        >
          <SheetTitle className="sr-only">قائمة استوديو الكاتب</SheetTitle>

          <div className="space-y-6 p-5">
            {/* Author Profile Header */}
            <div className="flex items-center gap-3 border-b border-border/60 pb-5">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <PenTool className="size-5" />
              </div>
              <div className="min-w-0 flex-1 text-start">
                <p className="font-heading text-sm font-bold text-foreground truncate">
                  {user?.name || "الكاتب"}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {user?.email || "استوديو روائع دمياط"}
                </p>
                <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  <Sparkles className="size-2.5" />
                  <span>كاتب معتمد</span>
                </div>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="space-y-1 text-start">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                أقسام الاستوديو
              </p>
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition-all",
                      tab.active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}

              <Link
                href="/studio/articles/new"
                onClick={() => setMobileDrawerOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition-all text-primary hover:bg-primary/10",
                  isNewArticle && "bg-primary text-primary-foreground",
                )}
              >
                <Plus className="size-4 shrink-0" />
                <span>{t("newArticle")}</span>
              </Link>
            </div>

            {/* Quick External Links */}
            <div className="space-y-1 text-start border-t border-border/50 pt-4">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                روابط سريعة
              </p>

              <Link
                href="/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all"
              >
                <span className="flex items-center gap-2.5">
                  <Home className="size-3.5 text-primary" />
                  <span>{siteT("backToSite")}</span>
                </span>
                <ExternalLink className="size-3 opacity-60" />
              </Link>

              {isAdminOrEditor && (
                <Link
                  href="/admin/dashboard"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all"
                >
                  <span className="flex items-center gap-2.5">
                    <Shield className="size-3.5 text-emerald-500" />
                    <span>لوحة الإدارة الرئيسية</span>
                  </span>
                  <ExternalLink className="size-3 opacity-60" />
                </Link>
              )}
            </div>
          </div>

          {/* Drawer Footer Controls */}
          <div className="border-t border-border/60 p-4 bg-muted/20 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-semibold">المظهر واللغة</span>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LocaleSwitcher />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
