"use client";

import { useGSAP } from "@gsap/react";
import { useCallback, useRef } from "react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import type { NavMode } from "../../nav-config";
import { NAV_EASE, dur, gsap } from "../../navbar-motion";
import { ArticlesMegaMenu } from "../../parts/articles-mega-menu";
import { NavBrand } from "../../parts/brand";
import { MenuToggle } from "../../parts/menu-toggle";
import { NavActions } from "../../parts/nav-actions";
import { NavItemDropdown } from "../../parts/nav-item-dropdown";
import { SkipLink } from "../../parts/skip-link";
import { useNavbarController } from "../../use-navbar-controller";
import { useNavbarScroll } from "../../use-navbar-scroll";
import { useNavItems } from "../../use-nav-items";
import { MinimalMobileMenu } from "./minimal-mobile-menu";

interface MinimalNavbarProps {
  mode?: NavMode;
}

export function MinimalNavbar({ mode = "site" }: MinimalNavbarProps) {
  const items = useNavItems(mode);
  const progressRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);

  const { scrolled, direction } = useNavbarScroll({
    scrolledAt: 12,
    delta: 8,
    progressRef,
  });

  const {
    menuOpen,
    setMenuOpen,
    toggleMenu,
    searchOpen,
    setSearchOpen,
  } = useNavbarController();

  // Smart hide/reveal animation: never hide if menu or search is open
  const shouldHide =
    direction === "down" && scrolled && !menuOpen && !searchOpen;

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      if (shouldHide) {
        gsap.to(header, {
          yPercent: -100,
          duration: dur(0.32),
          ease: NAV_EASE.inOut,
          overwrite: "auto",
        });
      } else {
        gsap.to(header, {
          yPercent: 0,
          duration: dur(0.35),
          ease: NAV_EASE.out,
          overwrite: "auto",
        });
      }
    },
    { dependencies: [shouldHide], scope: headerRef },
  );

  // Spotlight cursor tracking across the desktop links container
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = navContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty("--mouse-x", `${x}px`);
    el.style.setProperty("--mouse-y", `${y}px`);
  }, []);

  return (
    <>
      <SkipLink />

      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-50 w-full bg-background/95 backdrop-blur-xl transition-[border-color,background-color] duration-300",
          scrolled ? "bg-background/98 shadow-xs" : "bg-background/90",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Brand */}
          <NavBrand mode={mode} className="shrink-0" />

          {/* Center Navigation Links with Spotlight (Desktop lg:) */}
          <div
            ref={navContainerRef}
            onPointerMove={handlePointerMove}
            className="group/spotlight relative hidden flex-1 items-center justify-center lg:flex"
          >
            {/* Interactive Cursor Spotlight Glow */}
            <div
              className="pointer-events-none absolute inset-0 -mx-4 rounded-full opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100"
              style={{
                background:
                  "radial-gradient(130px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), color-mix(in srgb, var(--primary) 12%, transparent), transparent 70%)",
              }}
              aria-hidden="true"
            />

            <nav aria-label="Main Navigation">
              <ul className="flex items-center gap-1.5">
                {items.map((item) => {
                  if (item.mega === "categories" && mode === "site") {
                    return (
                      <li key={item.key}>
                        <ArticlesMegaMenu
                          label={item.label}
                          active={item.active}
                          tone="minimal"
                          panelClassName="rounded-2xl border border-border/80 bg-background/98 shadow-2xl backdrop-blur-2xl"
                          triggerClassName={({ active }) =>
                            cn(
                              "relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                              active
                                ? "bg-primary/10 text-primary font-extrabold"
                                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                            )
                          }
                        />
                      </li>
                    );
                  }

                  if (item.children && item.children.length > 0) {
                    return (
                      <li key={item.key}>
                        <NavItemDropdown
                          label={item.label}
                          active={item.active}
                          childrenItems={item.children}
                          tone="minimal"
                          panelClassName="rounded-2xl border border-border/80 bg-background/98 shadow-2xl backdrop-blur-2xl"
                          triggerClassName={({ active, open }) =>
                            cn(
                              "relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                              active || open
                                ? "bg-primary/10 text-primary font-extrabold"
                                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                            )
                          }
                        />
                      </li>
                    );
                  }

                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        aria-current={item.active ? "page" : undefined}
                        className={cn(
                          "relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                          item.active
                            ? "bg-primary/10 text-primary font-extrabold"
                            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                        )}
                      >
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Actions & Mobile Drawer Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <NavActions
              mode={mode}
              searchOpen={searchOpen}
              onSearchOpenChange={setSearchOpen}
            />

            <MenuToggle
              open={menuOpen}
              onToggle={toggleMenu}
              controlsId="minimal-mobile-menu"
            />
          </div>
        </div>

        {/* Bottom Hairline + Realtime Scroll Progress Line */}
        <div
          ref={progressRef}
          className="relative h-[2px] w-full overflow-hidden bg-border/40"
        >
          {/* Animated Sheen Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/30 via-secondary/40 to-primary/30" />

          {/* Dynamic Scroll Progress Bar */}
          <div
            className="absolute inset-y-0 start-0 bg-primary transition-[width] duration-75 ease-out"
            style={{ width: "calc(var(--nav-progress, 0) * 100%)" }}
          />
        </div>
      </header>

      {/* RTL-Aware Slide Drawer Mobile Menu */}
      <MinimalMobileMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        mode={mode}
      />
    </>
  );
}

