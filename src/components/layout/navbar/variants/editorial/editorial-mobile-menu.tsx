"use client";

import { useGSAP } from "@gsap/react";
import { ArrowUpRight, BookOpen, ChevronDown, ExternalLink, Shield, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/session-provider";

import { useHeaderCategories } from "@/components/layout/use-header-categories";
import type { NavMode } from "@/components/layout/navbar/nav-config";
import { NAV_EASE, dur, gsap } from "@/components/layout/navbar/navbar-motion";
import { useNavItems } from "@/components/layout/navbar/use-nav-items";

interface EditorialMobileMenuProps {
  open: boolean;
  onClose: () => void;
  mode: NavMode;
  id: string;
}

export function EditorialMobileMenu({
  open,
  onClose,
  mode,
  id,
}: EditorialMobileMenuProps) {
  const locale = useLocale();
  const t = useTranslations("common");
  const studioT = useTranslations("studio.nav");
  const siteT = useTranslations("site");
  const { user } = useSession();
  const { categories } = useHeaderCategories();
  const items = useNavItems(mode);

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({});

  const toggleSubMenu = (key: string) => {
    setOpenSubMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const overlayRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const isAdminOrEditor =
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  useGSAP(
    () => {
      const overlay = overlayRef.current;
      if (!overlay) return;

      const titleElements = overlay.querySelectorAll("[data-editorial-link]");
      const foot = overlay.querySelector("[data-editorial-foot]");

      if (isFirstRender.current) {
        isFirstRender.current = false;
        gsap.set(overlay, { autoAlpha: 0 });
        return;
      }

      if (open) {
        gsap.set(overlay, { autoAlpha: 1 });
        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        tl.fromTo(
          overlay,
          { opacity: 0 },
          { opacity: 1, duration: dur(0.3), ease: "power2.out" },
        );

        if (titleElements.length > 0) {
          tl.fromTo(
            titleElements,
            { y: 35, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: dur(0.45),
              stagger: dur(0.04),
              ease: NAV_EASE.out,
            },
            "-=0.2",
          );
        }

        if (foot) {
          tl.fromTo(
            foot,
            { y: 15, opacity: 0 },
            { y: 0, opacity: 1, duration: dur(0.35), ease: NAV_EASE.soft },
            "-=0.25",
          );
        }
      } else {
        gsap.to(overlay, {
          opacity: 0,
          duration: dur(0.25),
          ease: NAV_EASE.in,
          onComplete: () => {
            gsap.set(overlay, { autoAlpha: 0 });
          },
        });
      }
    },
    { dependencies: [open], scope: overlayRef },
  );

  return (
    <div
      ref={overlayRef}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={t("nav.menu")}
      className="fixed inset-0 z-50 flex flex-col bg-background/98 backdrop-blur-2xl lg:hidden"
    >
      {/* Top Bar with brand label and close button */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 px-6">
        <span className="font-heading text-sm font-bold tracking-widest text-muted-foreground uppercase">
          {siteT("name")} · {mode === "studio" ? studioT("studio") : t("nav.menu")}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("nav.closeMenu")}
          className="grid size-10 place-items-center rounded-full border border-border/80 bg-accent text-foreground transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <X className="size-5" />
        </button>
      </div>

      {/* Center Body with Staggered Display Links */}
      <div
        dir={locale === "ar" ? "rtl" : "ltr"}
        className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-8"
      >
        <div className="flex flex-col gap-3">
          {items.map((item, index) => {
            const hasMega = item.mega === "categories" && mode === "site";
            const numStr = String(index + 1).padStart(2, "0");

            if (hasMega) {
              return (
                <div key={item.key} data-editorial-link className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen((prev) => !prev)}
                    aria-expanded={categoriesOpen}
                    className="group flex items-baseline justify-between border-b border-border/40 py-3 text-start select-none cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-bold tracking-widest text-primary/60">
                        {numStr}
                      </span>
                      <span
                        className={cn(
                          "font-heading text-2xl font-extrabold tracking-tight transition-colors sm:text-3xl",
                          item.active ? "text-primary" : "text-foreground group-hover:text-primary",
                        )}
                      >
                        {item.label}
                      </span>
                    </div>
                    <ChevronDown
                      className={cn(
                        "size-5 text-muted-foreground transition-transform duration-300",
                        categoriesOpen && "rotate-180 text-primary",
                      )}
                    />
                  </button>

                  {/* Expandable Categories section — High-Legibility Editorial Rows */}
                  {categoriesOpen && (
                    <div className="my-3 flex flex-col gap-1 border-s-2 border-primary/40 ps-3 sm:ps-4 ms-2 sm:ms-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      {categories.map((cat, idx) => (
                        <Link
                          key={cat.id}
                          href={`/categories/${cat.slug}`}
                          onClick={onClose}
                          className="group/sub flex items-center justify-between rounded-xl px-3 py-3 text-start transition-all duration-200 hover:bg-accent/60 active:scale-[0.99]"
                        >
                          <span className="flex items-center gap-3.5 min-w-0">
                            {/* Prominent Number Pill Badge */}
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-bold text-primary transition-colors group-hover/sub:bg-primary group-hover/sub:text-primary-foreground">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            {/* Clear Bold Title */}
                            <span className="text-base font-bold text-foreground transition-colors group-hover/sub:text-primary truncate">
                              {cat.name}
                            </span>
                          </span>

                          {/* Always-Visible Trailing Arrow */}
                          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/60 transition-all duration-200 group-hover/sub:text-primary group-hover/sub:translate-x-0.5 group-hover/sub:opacity-100 rtl:-scale-x-100 rtl:group-hover/sub:-translate-x-0.5" />
                        </Link>
                      ))}

                      {/* Prominent "View All Articles" Foot Link */}
                      <Link
                        href="/articles"
                        onClick={onClose}
                        className="mt-2 flex items-center justify-between rounded-xl border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-xs font-bold text-primary transition-all hover:bg-primary hover:text-primary-foreground"
                      >
                        <span className="flex items-center gap-2">
                          <BookOpen className="size-3.5" />
                          <span>{t("viewAll")} ({t("nav.articles")})</span>
                        </span>
                        <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
                      </Link>
                    </div>
                  )}
                </div>
              );
            }

            if (item.children && item.children.length > 0) {
              const isSubOpen = !!openSubMenus[item.key];
              return (
                <div key={item.key} data-editorial-link className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => toggleSubMenu(item.key)}
                    aria-expanded={isSubOpen}
                    className="group flex items-baseline justify-between border-b border-border/40 py-3 text-start select-none cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-bold tracking-widest text-primary/60">
                        {numStr}
                      </span>
                      <span
                        className={cn(
                          "font-heading text-2xl font-extrabold tracking-tight transition-colors sm:text-3xl",
                          item.active || isSubOpen
                            ? "text-primary"
                            : "text-foreground group-hover:text-primary",
                        )}
                      >
                        {item.label}
                      </span>
                    </div>
                    <ChevronDown
                      className={cn(
                        "size-5 text-muted-foreground transition-transform duration-300",
                        isSubOpen && "rotate-180 text-primary",
                      )}
                    />
                  </button>

                  {isSubOpen && (
                    <div className="my-3 flex flex-col gap-1 border-s-2 border-primary/40 ps-3 sm:ps-4 ms-2 sm:ms-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      {item.children.map((child, idx) => (
                        <Link
                          key={child.id}
                          href={child.href}
                          target={child.target || "_self"}
                          onClick={onClose}
                          className="group/sub flex items-center justify-between rounded-xl px-3 py-3 text-start transition-all duration-200 hover:bg-accent/60 active:scale-[0.99]"
                        >
                          <span className="flex items-center gap-3.5 min-w-0">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-bold text-primary transition-colors group-hover/sub:bg-primary group-hover/sub:text-primary-foreground">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="text-base font-bold text-foreground transition-colors group-hover/sub:text-primary truncate">
                              {child.label}
                            </span>
                          </span>

                          {child.target === "_blank" ? (
                            <ExternalLink className="size-4 shrink-0 text-muted-foreground/60 transition-all duration-200 group-hover/sub:text-primary" />
                          ) : (
                            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/60 transition-all duration-200 group-hover/sub:text-primary group-hover/sub:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/sub:-translate-x-0.5" />
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div key={item.key} data-editorial-link className="border-b border-border/40">
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="group flex items-baseline justify-between py-3 text-start"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs font-bold tracking-widest text-primary/60">
                      {numStr}
                    </span>
                    <span
                      className={cn(
                        "font-heading text-2xl font-extrabold tracking-tight transition-colors sm:text-3xl",
                        item.active
                          ? "text-primary"
                          : "text-foreground group-hover:text-primary",
                      )}
                    >
                      {item.label}
                    </span>
                  </div>
                  <ArrowUpRight className="size-5 text-primary opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" />
                </Link>
              </div>
            );
          })}

          {mode === "studio" && (
            <div data-editorial-link className="mt-4 flex flex-col gap-2 pt-2">
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center justify-between py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                <span>{siteT("backToSite")}</span>
                <ExternalLink className="size-3.5" />
              </Link>
              {isAdminOrEditor && (
                <Link
                  href="/admin/dashboard"
                  onClick={onClose}
                  className="flex items-center justify-between py-2 text-xs font-bold text-emerald-600 hover:text-emerald-500"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="size-3.5" />
                    <span>{studioT("adminPanel")}</span>
                  </span>
                  <ExternalLink className="size-3.5" />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Editorial Footer */}
        <div data-editorial-foot className="mt-8 border-t border-border/70 pt-4">
          <div className="flex items-center justify-between">
            {user ? (
              <div className="min-w-0 flex-1 pe-4">
                <p className="truncate text-sm font-bold text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={onClose}
                className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground"
              >
                {t("nav.login")}
              </Link>
            )}

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LocaleSwitcher variant="compact" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

