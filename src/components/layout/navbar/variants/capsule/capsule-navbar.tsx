"use client";

import { useGSAP } from "@gsap/react";
import { useRef, useState } from "react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import type { NavMode } from "../../nav-config";
import { glideTo } from "../../navbar-motion";
import { ArticlesMegaMenu } from "../../parts/articles-mega-menu";
import { NavBrand } from "../../parts/brand";
import { MenuToggle } from "../../parts/menu-toggle";
import { NavActions } from "../../parts/nav-actions";
import { NavItemDropdown } from "../../parts/nav-item-dropdown";
import { SkipLink } from "../../parts/skip-link";
import { useNavbarController } from "../../use-navbar-controller";
import { useNavbarScroll } from "../../use-navbar-scroll";
import { useNavItems } from "../../use-nav-items";
import { EditorialMobileMenu } from "../editorial/editorial-mobile-menu";

interface CapsuleNavbarProps {
  mode?: NavMode;
}

export function CapsuleNavbar({ mode = "site" }: CapsuleNavbarProps) {
  const items = useNavItems(mode);
  const { scrolled } = useNavbarScroll({ scrolledAt: 12 });
  const {
    menuOpen,
    toggleMenu,
    closeMenu,
    searchOpen,
    setSearchOpen,
  } = useNavbarController({ lockScroll: true });

  const navRef = useRef<HTMLElement>(null);
  const ulRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // Maintain liquid indicator position on active item or hovered item with exact container-relative bounds
  useGSAP(
    () => {
      const ulEl = ulRef.current;
      const targetKey = hoveredKey ?? items.find((i) => i.active)?.key;
      const activeEl = targetKey
        ? ulEl?.querySelector<HTMLElement>(`[data-nav-key="${targetKey}"]`)
        : null;

      if (ulEl && activeEl) {
        const ulRect = ulEl.getBoundingClientRect();
        const elRect = activeEl.getBoundingClientRect();
        glideTo(
          indicatorRef.current,
          {
            x: elRect.left - ulRect.left,
            width: elRect.width,
          },
          {
            immediate: hoveredKey === null && !indicatorRef.current?.style.width,
          },
        );
      } else {
        glideTo(indicatorRef.current, null);
      }
    },
    { dependencies: [hoveredKey, items], scope: navRef },
  );

  return (
    <>
      <SkipLink />

      <header
        className={cn(
          "sticky top-0 z-50 flex h-16 w-full items-center justify-center px-3 sm:px-6 transition-all duration-300",
          scrolled ? "py-1.5" : "py-2 sm:py-3",
        )}
      >
        {/* Floating Capsule Container */}
        <div
          className={cn(
            "relative mx-auto flex h-12 sm:h-14 w-full max-w-6xl items-center justify-between rounded-full border border-border/70 bg-background/80 px-3 sm:px-5 shadow-xs backdrop-blur-xl transition-all duration-300",
            scrolled &&
              "border-border/90 bg-background/90 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] sm:max-w-5xl",
          )}
        >
          {/* Brand Logo */}
          <NavBrand mode={mode} className="pe-1 sm:pe-3" />

          {/* Center Links with Liquid Pill Indicator (Desktop lg:) */}
          <nav
            ref={navRef}
            aria-label="Navigation"
            onMouseLeave={() => setHoveredKey(null)}
            className="relative hidden flex-1 items-center justify-center lg:flex"
          >
            <ul ref={ulRef} className="relative flex items-center gap-1">
              {/* The gliding liquid highlight pill anchored at physical left-0 */}
              <span
                ref={indicatorRef}
                data-liquid-indicator
                style={{ left: 0 }}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-8.5 rounded-full bg-primary/10 opacity-0"
                aria-hidden="true"
              />
              {items.map((item) => {
                const isItemHovered = hoveredKey === item.key;
                const isItemActive = item.active;

                if (item.mega === "categories" && mode === "site") {
                  return (
                    <li
                      key={item.key}
                      data-nav-key={item.key}
                      onMouseEnter={() => setHoveredKey(item.key)}
                    >
                      <ArticlesMegaMenu
                        label={item.label}
                        active={isItemActive}
                        tone="glass"
                        panelClassName="rounded-3xl border border-border/80 dark:border-white/15 bg-card/92 dark:bg-[#0c1017]/94 text-foreground dark:text-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.75)] backdrop-blur-3xl backdrop-saturate-150 ring-1 ring-black/5 dark:ring-white/10"
                        triggerClassName={({ open, active }) =>
                          cn(
                            "relative z-10 inline-flex h-8.5 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                            active || isItemHovered || open
                              ? "text-primary"
                              : "text-foreground/80 hover:text-foreground",
                          )
                        }
                      />
                    </li>
                  );
                }

                if (item.children && item.children.length > 0) {
                  return (
                    <li
                      key={item.key}
                      data-nav-key={item.key}
                      onMouseEnter={() => setHoveredKey(item.key)}
                    >
                      <NavItemDropdown
                        label={item.label}
                        active={isItemActive}
                        childrenItems={item.children}
                        tone="glass"
                        panelClassName="rounded-3xl border border-border/80 dark:border-white/15 bg-card/92 dark:bg-[#0c1017]/94 text-foreground dark:text-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.75)] backdrop-blur-3xl"
                        triggerClassName={({ open, active }) =>
                          cn(
                            "relative z-10 inline-flex h-8.5 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                            active || isItemHovered || open
                              ? "text-primary"
                              : "text-foreground/80 hover:text-foreground",
                          )
                        }
                      />
                    </li>
                  );
                }

                return (
                  <li
                    key={item.key}
                    data-nav-key={item.key}
                    onMouseEnter={() => setHoveredKey(item.key)}
                  >
                    <Link
                      href={item.href}
                      aria-current={isItemActive ? "page" : undefined}
                      className={cn(
                        "relative z-10 inline-flex h-8.5 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        isItemActive || isItemHovered
                          ? "text-primary"
                          : "text-foreground/80 hover:text-foreground",
                      )}
                    >
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right Controls: Actions & Mobile Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <NavActions
              mode={mode}
              searchOpen={searchOpen}
              onSearchOpenChange={setSearchOpen}
            />

            <MenuToggle
              open={menuOpen}
              onToggle={toggleMenu}
              controlsId="capsule-mobile-menu"
            />
          </div>
        </div>
      </header>

      {/* Full-screen Editorial Overlay Mobile Menu */}
      <EditorialMobileMenu
        id="capsule-mobile-menu"
        open={menuOpen}
        onClose={closeMenu}
        mode={mode}
      />
    </>
  );
}

