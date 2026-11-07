"use client";

import { useGSAP } from "@gsap/react";
import { useLocale, useTranslations } from "next-intl";
import { useRef } from "react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import type { NavMode } from "../../nav-config";
import { NAV_EASE, dur, gsap } from "../../navbar-motion";
import { ArticlesMegaMenu } from "../../parts/articles-mega-menu";
import { NavItemDropdown } from "../../parts/nav-item-dropdown";
import { NavBrand } from "../../parts/brand";
import { MenuToggle } from "../../parts/menu-toggle";
import { NavActions } from "../../parts/nav-actions";
import { SkipLink } from "../../parts/skip-link";
import { useNavbarController } from "../../use-navbar-controller";
import { useNavbarScroll } from "../../use-navbar-scroll";
import { useNavItems } from "../../use-nav-items";
import { EditorialMobileMenu } from "./editorial-mobile-menu";

interface EditorialNavbarProps {
  mode?: NavMode;
}

export function EditorialNavbar({ mode = "site" }: EditorialNavbarProps) {
  const locale = useLocale();
  const siteT = useTranslations("site");
  const items = useNavItems(mode);
  const { scrolled } = useNavbarScroll({ scrolledAt: 10 });
  const {
    menuOpen,
    toggleMenu,
    closeMenu,
    searchOpen,
    setSearchOpen,
  } = useNavbarController({ lockScroll: true });

  const utilityRowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Animate the utility row out on scroll
  useGSAP(
    () => {
      const row = utilityRowRef.current;
      if (!row) return;

      if (scrolled) {
        gsap.to(row, {
          height: 0,
          opacity: 0,
          duration: dur(0.3),
          ease: NAV_EASE.inOut,
          overwrite: "auto",
        });
      } else {
        gsap.to(row, {
          height: 24,
          opacity: 1,
          duration: dur(0.35),
          ease: NAV_EASE.out,
          overwrite: "auto",
        });
      }
    },
    { dependencies: [scrolled], scope: headerRef },
  );

  // Split links around centered brand
  const mid = Math.ceil(items.length / 2);
  const leftLinks = items.slice(0, mid);
  const rightLinks = items.slice(mid);

  const linkClass = (active: boolean) =>
    cn(
      "group relative inline-flex h-9 items-center px-3 text-xs font-bold uppercase tracking-wider transition-colors outline-none",
      active ? "text-primary" : "text-foreground/80 hover:text-foreground",
    );

  const underlineClass = (active: boolean) =>
    cn(
      "absolute inset-x-2 bottom-1 h-[2px] bg-primary transition-transform duration-300 ease-out origin-center",
      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
    );

  return (
    <>
      <SkipLink />

      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-50 w-full border-b border-border/70 bg-background/90 backdrop-blur-xl transition-[box-shadow,background-color] duration-300",
          scrolled && "bg-background/98 shadow-sm",
        )}
      >
        {/* Collapsing Slim Utility Row (Desktop only) */}
        <div
          ref={utilityRowRef}
          className="hidden h-6 overflow-hidden border-b border-border/40 text-[10px] font-semibold text-muted-foreground lg:block"
        >
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
            <span className="truncate">
              🌊 {locale === "ar" ? "دمياط، ملتقى النهر بالبحر" : "Damietta, where Nile meets Sea"}
            </span>
            <span className="font-mono tracking-widest uppercase">
              {siteT("tagline")}
            </span>
          </div>
        </div>

        {/* Main Editorial Bar */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Mobile Left / Desktop Left Links */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Desktop Left-half links */}
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation left">
              {leftLinks.map((item) => {
                if (item.mega === "categories" && mode === "site") {
                  return (
                    <ArticlesMegaMenu
                      key={item.key}
                      label={item.label}
                      active={item.active}
                      tone="editorial"
                      panelClassName="rounded-2xl border border-border/80 bg-background/98 shadow-2xl backdrop-blur-2xl"
                      triggerClassName={({ active }) => linkClass(active)}
                    />
                  );
                }

                if (item.children && item.children.length > 0) {
                  return (
                    <NavItemDropdown
                      key={item.key}
                      label={item.label}
                      active={item.active}
                      childrenItems={item.children}
                      tone="editorial"
                      panelClassName="rounded-2xl border border-border/80 bg-background/98 shadow-2xl backdrop-blur-2xl"
                      triggerClassName={({ active }) => linkClass(active)}
                    />
                  );
                }

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={linkClass(item.active)}
                  >
                    <span>{item.label}</span>
                    <span className={underlineClass(item.active)} aria-hidden="true" />
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Brand Logo */}
            <div className="lg:hidden">
              <NavBrand mode={mode} collapseName={false} />
            </div>
          </div>

          {/* Centered Brand on Desktop */}
          <div className="hidden lg:flex items-center justify-center">
            <NavBrand
              mode={mode}
              collapseName={false}
              className="flex-col items-center gap-0.5"
              logoClassName="size-8"
              nameClassName="text-base font-extrabold tracking-widest uppercase"
            />
          </div>

          {/* Right Links (Desktop) & Right Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Desktop Right-half links */}
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation right">
              {rightLinks.map((item) => {
                if (item.children && item.children.length > 0) {
                  return (
                    <NavItemDropdown
                      key={item.key}
                      label={item.label}
                      active={item.active}
                      childrenItems={item.children}
                      tone="editorial"
                      panelClassName="rounded-2xl border border-border/80 bg-background/98 shadow-2xl backdrop-blur-2xl"
                      triggerClassName={({ active }) => linkClass(active)}
                    />
                  );
                }

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={linkClass(item.active)}
                  >
                    <span>{item.label}</span>
                    <span className={underlineClass(item.active)} aria-hidden="true" />
                  </Link>
                );
              })}
            </nav>

            <div className="hidden h-4 w-px bg-border/60 lg:block" />

            {/* Nav Actions */}
            <NavActions
              mode={mode}
              searchOpen={searchOpen}
              onSearchOpenChange={setSearchOpen}
              searchTakeover
            />

            {/* Mobile Hamburger Menu Toggle */}
            <MenuToggle
              open={menuOpen}
              onToggle={toggleMenu}
              controlsId="editorial-mobile-menu"
            />
          </div>
        </div>
      </header>

      {/* Full-screen Editorial Overlay Menu */}
      <EditorialMobileMenu
        id="editorial-mobile-menu"
        open={menuOpen}
        onClose={closeMenu}
        mode={mode}
      />
    </>
  );
}

