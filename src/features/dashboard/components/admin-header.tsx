"use client";

import { useState } from "react";
import { ExternalLink, Home, Menu, Sparkles } from "lucide-react";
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
  const pathname = usePathname();
  const { user } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Derive current active page name
  const pageMap: Record<string, string> = {
    "/admin/dashboard": t("dashboard"),
    "/admin/articles": t("articles"),
    "/admin/comments": t("comments"),
    "/admin/categories": t("categories"),
    "/admin/tags": t("tags"),
    "/admin/media": t("media"),
    "/admin/users": t("users"),
    "/admin/audit-log": t("auditLog"),
  };

  const activeTitle = Object.entries(pageMap).find(([path]) =>
    pathname === path || (path !== "/admin/dashboard" && pathname.startsWith(path)),
  )?.[1] ?? t("dashboard");

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-background/80 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Mobile Sheet Trigger */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden size-9 rounded-xl border border-border/60 hover:bg-accent"
            aria-label={siteT("name")}
          >
            <Menu className="size-5" />
          </Button>

          {/* Current Route Breadcrumb / Badge */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1 text-primary">
                <Sparkles className="size-3" />
                <span>{t("dashboard")}</span>
              </span>
              <span className="text-border">/</span>
            </div>
            <h2 className="font-heading text-sm sm:text-base font-bold text-foreground">
              {activeTitle}
            </h2>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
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