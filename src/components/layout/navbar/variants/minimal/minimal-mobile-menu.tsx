"use client";

import { ArrowUpRight, ChevronDown, ExternalLink, Shield } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/session-provider";

import { useHeaderCategories } from "@/components/layout/use-header-categories";
import type { NavMode } from "@/components/layout/navbar/nav-config";
import { NavBrand } from "@/components/layout/navbar/parts/brand";
import { useNavItems } from "@/components/layout/navbar/use-nav-items";

interface MinimalMobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: NavMode;
}

export function MinimalMobileMenu({
  open,
  onOpenChange,
  mode,
}: MinimalMobileMenuProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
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

  const isAdminOrEditor =
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRtl ? "right" : "left"}
        className="flex w-80 max-w-[85vw] flex-col justify-between border-border/70 bg-background/98 p-0 backdrop-blur-2xl"
      >
        <SheetHeader className="border-b border-border/60 p-5 text-start">
          <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
          <SheetDescription className="sr-only">Navigation Drawer</SheetDescription>
          <NavBrand mode={mode} collapseName={false} />
        </SheetHeader>

        {/* Scrollable Nav Area */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            {mode === "studio" ? studioT("sections") : t("nav.label")}
          </p>

          <nav className="flex flex-col gap-1">
            {items.map((item) => {
              const Icon = item.icon;
              const hasMega = item.mega === "categories" && mode === "site";

              if (hasMega) {
                return (
                  <div key={item.key} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setCategoriesOpen((prev) => !prev)}
                      aria-expanded={categoriesOpen}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-colors select-none cursor-pointer",
                        item.active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-accent",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="size-4 shrink-0 text-primary" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-3.5 text-muted-foreground transition-transform duration-200",
                          categoriesOpen && "rotate-180 text-primary",
                        )}
                      />
                    </button>

                    {categoriesOpen && (
                      <div className="my-1 ms-4 flex flex-col gap-0.5 border-s-2 border-primary/20 ps-2">
                        {categories.map((cat) => (
                          <Link
                            key={cat.id}
                            href={`/categories/${cat.slug}`}
                            onClick={close}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            {cat.name}
                          </Link>
                        ))}
                        <Link
                          href="/articles"
                          onClick={close}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10"
                        >
                          <span>{t("viewAll")} ({t("nav.articles")})</span>
                          <ArrowUpRight className="size-3 rtl:-scale-x-100" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              }

              if (item.children && item.children.length > 0) {
                const isSubOpen = !!openSubMenus[item.key];
                return (
                  <div key={item.key} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => toggleSubMenu(item.key)}
                      aria-expanded={isSubOpen}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-colors select-none cursor-pointer",
                        item.active || isSubOpen
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-accent",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="size-4 shrink-0 text-primary" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-3.5 text-muted-foreground transition-transform duration-200",
                          isSubOpen && "rotate-180 text-primary",
                        )}
                      />
                    </button>

                    {isSubOpen && (
                      <div className="my-1 ms-4 flex flex-col gap-0.5 border-s-2 border-primary/20 ps-2">
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={child.href}
                            target={child.target || "_self"}
                            onClick={close}
                            className={cn(
                              "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                              child.active
                                ? "bg-primary/10 text-primary font-bold"
                                : "text-muted-foreground hover:bg-accent hover:text-foreground",
                            )}
                          >
                            <span>{child.label}</span>
                            {child.target === "_blank" ? (
                              <ExternalLink className="size-3 opacity-60" />
                            ) : null}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={close}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition-all",
                    item.active
                      ? "bg-primary text-primary-foreground shadow-2xs font-extrabold"
                      : "text-foreground hover:bg-accent",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Quick links for studio */}
          {mode === "studio" && (
            <div className="mt-5 border-t border-border/50 pt-4">
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                {studioT("quickLinks")}
              </p>
              <Link
                href="/"
                onClick={close}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <span>{siteT("backToSite")}</span>
                <ExternalLink className="size-3.5 opacity-60" />
              </Link>
              {isAdminOrEditor && (
                <Link
                  href="/admin/dashboard"
                  onClick={close}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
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
        </div>

        {/* Footer Area with Theme, Locale and User Info */}
        <div className="border-t border-border/60 bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            {user ? (
              <div className="min-w-0 flex-1 pe-2">
                <p className="truncate text-xs font-bold text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {user.email}
                </p>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={close}
                className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground"
              >
                {t("nav.login")}
              </Link>
            )}

            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <LocaleSwitcher variant="compact" />
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

