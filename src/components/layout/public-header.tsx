"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import { DesktopNavigation } from "./desktop-navigation";
import { HeaderSearch } from "./header-search";
import { MobileMenu } from "./mobile-menu";
import { UserMenu } from "./user-menu";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

export function PublicHeader() {
  const siteT = useTranslations("site");
  const t = useTranslations("common");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearchOpen = (open: boolean) => {
    setSearchOpen(open);
    if (open) setMobileOpen(false);
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary focus:ring-2 focus:ring-primary"
      >
        {t("skipToContent")}
      </a>

      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 md:px-6">
          <Link
            href="/"
            aria-label={siteT("name")}
            className={cn(
              "flex shrink-0 items-center gap-2 font-heading font-bold tracking-tight transition-[width,font-size] duration-300 motion-reduce:transition-none",
              searchOpen ? "text-base sm:text-xl" : "text-lg sm:text-xl",
            )}
          >
            <BrandLogo
              size="md"
              alt=""
              className={cn(
                "transition-[width] duration-300 motion-reduce:transition-none",
                searchOpen ? "w-8 sm:w-10" : "w-10",
              )}
            />
            <span
              className={cn("hidden sm:inline", searchOpen && "hidden md:inline")}
              translate="no"
            >
              {siteT("name")}
            </span>
          </Link>

          <DesktopNavigation searchOpen={searchOpen} />

          <div className="flex-1 lg:hidden" aria-hidden />

          <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
            <HeaderSearch open={searchOpen} onOpenChange={handleSearchOpen} />
            <ThemeToggle />
            <LocaleSwitcher />
            <NotificationBell />
            <UserMenu />

            {/* Old project animated 3-bar hamburger button */}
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

        {/* Mobile Dropdown View */}
        <MobileMenu open={mobileOpen} onOpenChange={setMobileOpen} />
      </header>
    </>
  );
}