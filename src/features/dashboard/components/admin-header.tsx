"use client";

import { useState } from "react";
import { ChevronRight, ExternalLink, Home, LayoutDashboard, Menu, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AdminSidebar } from "./admin-sidebar";
import { useSession } from "@/providers/session-provider";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

export function AdminHeader() {
  const siteT = useTranslations("site");
  const t = useTranslations("admin.nav");
  const commonT = useTranslations("common");
  const pathname = usePathname();
  const { user } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Derive current active page name & href
  const pageMap: Array<{ prefix: string; title: string }> = [
    { prefix: "/admin/dashboard", title: t("dashboard") },
    { prefix: "/admin/articles", title: t("articles") },
    { prefix: "/admin/comments", title: t("comments") },
    { prefix: "/admin/categories", title: t("categories") },
    { prefix: "/admin/tags", title: t("tags") },
    { prefix: "/admin/media", title: t("media") },
    { prefix: "/admin/menus", title: t("menus") },
    { prefix: "/admin/settings", title: t("settings") },
    { prefix: "/admin/users", title: t("users") },
    { prefix: "/admin/audit-log", title: t("auditLog") },
  ];

  const isDashboardRoot = pathname === "/admin/dashboard";

  const activeMatch = pageMap.find((item) =>
    pathname === item.prefix || (item.prefix !== "/admin/dashboard" && pathname.startsWith(item.prefix)),
  );

  const activeTitle = activeMatch?.title ?? t("dashboard");
  const activeHref = activeMatch?.prefix ?? "/admin/dashboard";
  const isSubpage = !isDashboardRoot && pathname !== activeHref;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-background/80 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Sheet Trigger */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden size-9 rounded-xl border border-border/60 hover:bg-accent shrink-0"
            aria-label={siteT("name")}
          >
            <Menu className="size-5" />
          </Button>

          {/* Current Route Breadcrumb / Badge */}
          {isDashboardRoot ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <LayoutDashboard className="size-4" />
              </div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-sm sm:text-base font-bold text-foreground">
                  {t("dashboard")}
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground border border-border/60">
                  {t("overview")}
                </span>
              </div>
            </div>
          ) : (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-primary transition-colors group shrink-0"
              >
                <LayoutDashboard className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="hidden sm:inline">{t("dashboard")}</span>
              </Link>

              <ChevronRight
                className="size-3.5 text-muted-foreground/60 rtl:rotate-180 shrink-0"
                aria-hidden="true"
              />

              {isSubpage ? (
                <>
                  <Link
                    href={activeHref}
                    className="font-semibold text-muted-foreground hover:text-primary transition-colors truncate max-w-[120px] sm:max-w-none"
                  >
                    {activeTitle}
                  </Link>
                  <ChevronRight
                    className="size-3.5 text-muted-foreground/60 rtl:rotate-180 shrink-0"
                    aria-hidden="true"
                  />
                  <h1 className="font-heading font-bold text-foreground truncate max-w-[140px] sm:max-w-none">
                    {commonT("details") ?? "التفاصيل"}
                  </h1>
                </>
              ) : (
                <h1 className="font-heading font-bold text-foreground truncate">
                  {activeTitle}
                </h1>
              )}
            </nav>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            href="/"
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground"
          >
            <Home className="size-3.5 text-primary" aria-hidden="true" />
            <span>{siteT("backToSite")}</span>
            <ExternalLink className="size-3 text-muted-foreground" aria-hidden="true" />
          </Link>

          <div className="h-4 w-px bg-border/80 hidden sm:block" />

          <ThemeToggle />
          <LocaleSwitcher />
          <NotificationBell />
          <UserMenu />
        </div>
      </header>

      {/* Mobile Drawer Sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="right" className="p-0 w-72 max-w-[85vw] border-s border-border">
          <SheetTitle className="sr-only">{t("mobileMenu")}</SheetTitle>
          <AdminSidebar
            role={user?.role ?? "EDITOR"}
            onNavigate={() => setMobileOpen(false)}
            className="w-full border-none"
          />
        </SheetContent>
      </Sheet>
    </>
  );
}