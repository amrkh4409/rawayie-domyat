"use client";

import { useGSAP } from "@gsap/react";
import { ArrowUpRight, ChevronDown, ExternalLink, Shield } from "lucide-react";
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

interface CapsuleMobileMenuProps {
  open: boolean;
  onClose: () => void;
  mode: NavMode;
  id: string;
}

export function CapsuleMobileMenu({
  open,
  onClose,
  mode,
  id,
}: CapsuleMobileMenuProps) {
  const locale = useLocale();
  const t = useTranslations("common");
  const studioT = useTranslations("studio.nav");
  const siteT = useTranslations("site");
  const { user } = useSession();
  const { categories } = useHeaderCategories();
  const items = useNavItems(mode);

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const isAdminOrEditor =
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  useGSAP(
    () => {
      const card = cardRef.current;
      const backdrop = containerRef.current?.querySelector("[data-menu-backdrop]");
      const linkElements = card?.querySelectorAll("[data-stagger-item]");

      if (!card || !backdrop) return;

      if (isFirstRender.current) {
        isFirstRender.current = false;
        gsap.set(containerRef.current, { autoAlpha: 0 });
        return;
      }

      if (open) {
        gsap.set(containerRef.current, { autoAlpha: 1 });
        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        tl.fromTo(
          backdrop,
          { opacity: 0 },
          { opacity: 1, duration: dur(0.35), ease: "power2.out" },
          0,
        )
          .fromTo(
            card,
            {
              scale: 0.94,
              y: -16,
              opacity: 0,
              filter: "blur(8px)",
            },
            {
              scale: 1,
              y: 0,
              opacity: 1,
              filter: "blur(0px)",
              duration: dur(0.45),
              ease: NAV_EASE.out,
              clearProps: "filter",
            },
            0,
          );

        if (linkElements && linkElements.length > 0) {
          tl.fromTo(
            linkElements,
            { y: 8, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: dur(0.3),
              stagger: dur(0.025),
              ease: NAV_EASE.soft,
            },
            "-=0.25",
          );
        }
      } else {
        const tl = gsap.timeline({
          defaults: { overwrite: "auto" },
          onComplete: () => {
            gsap.set(containerRef.current, { autoAlpha: 0 });
          },
        });

        tl.to(card, {
          scale: 0.96,
          y: -10,
          opacity: 0,
          duration: dur(0.22),
          ease: NAV_EASE.in,
        }).to(
          backdrop,
          { opacity: 0, duration: dur(0.2), ease: "power2.in" },
          "<0.05",
        );
      }
    },
    { dependencies: [open], scope: containerRef },
  );

  return (
    <div
      ref={containerRef}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={t("nav.menu")}
      className="fixed inset-0 top-16 z-40 lg:hidden"
    >
      {/* Blurred Backdrop */}
      <div
        data-menu-backdrop
        onClick={onClose}
        className="absolute inset-0 bg-background/50 backdrop-blur-md"
        aria-hidden="true"
      />

      {/* Floating Glass Card */}
      <div className="relative mx-auto max-w-lg px-4 pt-2">
        <div
          ref={cardRef}
          dir={locale === "ar" ? "rtl" : "ltr"}
          className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl border border-border/70 bg-card/90 p-4 shadow-2xl backdrop-blur-2xl"
        >
          {/* Main Navigation Links */}
          <nav className="flex flex-col gap-1">
            {items.map((item) => {
              const Icon = item.icon;
              const hasMega = item.mega === "categories" && mode === "site";

              if (hasMega) {
                return (
                  <div key={item.key} data-stagger-item className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setCategoriesOpen((prev) => !prev)}
                      aria-expanded={categoriesOpen}
                      className={cn(
                        "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition-all select-none cursor-pointer",
                        item.active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-accent/70",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="size-4 shrink-0 text-primary" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 text-muted-foreground transition-transform duration-300",
                          categoriesOpen && "rotate-180 text-primary",
                        )}
                      />
                    </button>

                    {/* Collapsible Categories Grid */}
                    <div
                      className={cn(
                        "grid transition-all duration-300 ease-in-out",
                        categoriesOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0 pointer-events-none",
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="my-1.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-accent/40 p-2">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              href={`/categories/${cat.slug}`}
                              onClick={onClose}
                              className="group flex flex-col rounded-xl px-2.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-background/80 hover:text-primary"
                            >
                              <span className="truncate">{cat.name}</span>
                            </Link>
                          ))}
                          <Link
                            href="/articles"
                            onClick={onClose}
                            className="col-span-2 flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10"
                          >
                            <span>{t("viewAll")} ({t("nav.articles")})</span>
                            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onClose}
                  data-stagger-item
                  className={cn(
                    "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition-all",
                    item.active
                      ? "bg-primary/10 text-primary shadow-2xs font-extrabold"
                      : "text-foreground hover:bg-accent/70",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0 text-primary" />
                    <span>{item.label}</span>
                  </span>
                  {item.active && (
                    <span className="size-1.5 rounded-full bg-primary" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Quick links & Studio extras */}
          {mode === "studio" && (
            <div data-stagger-item className="mt-3 border-t border-border/60 pt-3">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {studioT("quickLinks")}
              </p>
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <span>{siteT("backToSite")}</span>
                <ExternalLink className="size-3.5 opacity-60" />
              </Link>
              {isAdminOrEditor && (
                <Link
                  href="/admin/dashboard"
                  onClick={onClose}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="size-3.5 text-emerald-500" />
                    <span>{studioT("adminPanel")}</span>
                  </span>
                  <ExternalLink className="size-3.5 opacity-60" />
                </Link>
              )}
            </div>
          )}

          {/* User Section / Login Button */}
          <div data-stagger-item className="mt-4 border-t border-border/60 pt-3">
            {user ? (
              <div className="flex items-center justify-between rounded-2xl bg-accent/40 p-2.5">
                <div className="min-w-0 flex-1 px-1">
                  <p className="truncate text-xs font-bold text-foreground">
                    {user.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <ThemeToggle />
                  <LocaleSwitcher variant="compact" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="flex-1 rounded-full bg-primary py-2.5 text-center text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  {t("nav.login")}
                </Link>
                <div className="flex items-center gap-1">
                  <ThemeToggle />
                  <LocaleSwitcher variant="compact" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

