"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Anchor,
  Compass,
  ExternalLink,
  ChevronDown,
  Layout,
  PanelBottom,
  Sparkles,
  Layers,
  FolderTree,
} from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MenuItemView, MenuView } from "@/types/api/menu";

interface MenuLivePreviewProps {
  menu: MenuView;
  locale: string;
}

export function MenuLivePreview({ menu, locale }: MenuLivePreviewProps) {
  const t = useTranslations("admin.menus");
  const isAr = locale === "ar";

  const rootItems: MenuItemView[] = menu.tree || [];

  // Default mode depends on the menu's assigned location
  const defaultMode =
    menu.location === "FOOTER_PRIMARY" || menu.location === "FOOTER_SECONDARY"
      ? "footer"
      : "navbar";
  const [previewMode, setPreviewMode] = useState<"navbar" | "footer">(defaultMode);
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);

  const getItemLabel = (item: MenuItemView) => {
    const targetLocale = isAr ? "AR" : "EN";
    const trans =
      item.translations.find((tr) => tr.locale === targetLocale) ||
      item.translations[0];
    return trans?.label || item.url;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Preview Controls Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/40 p-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
            <Sparkles className="size-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-foreground font-heading">
              {t("previewTab")} · {menu.name}
            </h4>
            <p className="text-[11px] text-muted-foreground">{t("previewHint")}</p>
          </div>
        </div>

        {/* Preview Placement Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
          <Button
            type="button"
            size="sm"
            variant={previewMode === "navbar" ? "default" : "ghost"}
            onClick={() => setPreviewMode("navbar")}
            className={cn(
              "h-7 text-xs font-semibold rounded-lg gap-1.5 px-3 transition-all",
              previewMode === "navbar"
                ? "bg-background text-foreground shadow-xs border border-border/80"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Layout className="size-3.5" />
            <span>{t("previewModeNavbar")}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={previewMode === "footer" ? "default" : "ghost"}
            onClick={() => setPreviewMode("footer")}
            className={cn(
              "h-7 text-xs font-semibold rounded-lg gap-1.5 px-3 transition-all",
              previewMode === "footer"
                ? "bg-background text-foreground shadow-xs border border-border/80"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <PanelBottom className="size-3.5" />
            <span>{t("previewModeFooter")}</span>
          </Button>
        </div>
      </div>

      {/* Preview Stage Container */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card/80 via-card/50 to-background p-6 sm:p-10 shadow-sm min-h-[340px] flex flex-col justify-center">
        {/* Subtle decorative background watermarks */}
        <div className="absolute top-0 start-1/4 size-72 rounded-full bg-primary/[0.04] blur-3xl pointer-events-none" />
        <Compass className="size-64 absolute -bottom-12 -end-12 text-primary/[0.02] dark:text-primary/[0.04] pointer-events-none" />

        {rootItems.length === 0 ? (
          <div className="relative z-10 flex flex-col items-center justify-center p-8 text-center text-xs text-muted-foreground">
            <Layers className="size-8 text-muted-foreground/40 mb-2" />
            <p>{t("noItems")}</p>
          </div>
        ) : previewMode === "navbar" ? (
          /* NAVBAR PREVIEW */
          <div className="relative z-10 w-full max-w-4xl mx-auto">
            <div className="flex items-center justify-between rounded-full border border-border/80 bg-background/90 px-4 sm:px-6 py-2.5 shadow-lg backdrop-blur-2xl">
              {/* Brand Logo Mockup */}
              <div className="flex items-center gap-2 pe-3 border-e border-border/50 shrink-0">
                <BrandLogo size="xs" alt="Logo" className="h-7 w-auto" />
                <span className="text-xs font-bold font-heading text-foreground hidden sm:inline">
                  روائع دمياط
                </span>
              </div>

              {/* Navigation Center Items */}
              <nav className="flex-1 flex items-center justify-center gap-1 sm:gap-2 px-2 overflow-x-auto">
                {rootItems.map((item) => {
                  const label = getItemLabel(item);
                  const hasChildren = item.children && item.children.length > 0;
                  const isDropdownOpen = activeDropdownId === item.id;

                  if (hasChildren) {
                    return (
                      <div
                        key={item.id}
                        className="relative"
                        onMouseEnter={() => setActiveDropdownId(item.id)}
                        onMouseLeave={() => setActiveDropdownId(null)}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setActiveDropdownId(isDropdownOpen ? null : item.id)
                          }
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-all cursor-pointer select-none",
                            isDropdownOpen
                              ? "bg-primary/10 text-primary"
                              : "text-foreground/80 hover:text-foreground hover:bg-accent/60",
                          )}
                        >
                          <span>{label}</span>
                          <ChevronDown
                            className={cn(
                              "size-3 transition-transform duration-200",
                              isDropdownOpen && "rotate-180",
                            )}
                          />
                        </button>

                        {/* Dropdown Card */}
                        {isDropdownOpen && (
                          <div className="absolute top-full start-0 mt-2 z-50 flex flex-col gap-1 min-w-[210px] rounded-2xl border border-border/80 dark:border-white/15 bg-card/95 dark:bg-[#0c1017]/95 p-2 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
                            {item.children?.map((child) => {
                              const childLabel = getItemLabel(child);
                              return (
                                <a
                                  key={child.id}
                                  href={child.url}
                                  onClick={(e) => e.preventDefault()}
                                  className="group flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold rounded-xl text-foreground/90 hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                                >
                                  <span className="truncate">{childLabel}</span>
                                  {child.target === "_blank" ? (
                                    <ExternalLink className="size-3 opacity-60 group-hover:opacity-100 shrink-0" />
                                  ) : (
                                    <span className="size-1.5 rounded-full bg-primary/40 group-hover:bg-primary shrink-0" />
                                  )}
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      onClick={(e) => e.preventDefault()}
                      className="inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-bold text-foreground/80 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer shrink-0"
                    >
                      <span>{label}</span>
                      {item.target === "_blank" && (
                        <ExternalLink className="size-3 opacity-60" />
                      )}
                    </a>
                  );
                })}
              </nav>

              {/* Mock Actions */}
              <div className="flex items-center gap-2 ps-3 border-s border-border/50 shrink-0">
                <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-bold">
                  AR
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* FOOTER PREVIEW */
          <div className="relative z-10 w-full max-w-xl mx-auto rounded-3xl border border-border/70 bg-card/90 p-6 shadow-md backdrop-blur-xl">
            <div className="flex items-center gap-2.5 pb-4 border-b border-border/60 mb-4">
              <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Anchor className="size-4" />
              </div>
              <div>
                <h5 className="text-sm font-bold font-heading text-foreground">
                  {menu.name}
                </h5>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                  {menu.location ? t(`locations.${menu.location}`) : t("noLocation")}
                </span>
              </div>
            </div>

            <ul className="flex flex-col gap-2.5">
              {rootItems.map((item) => {
                const label = getItemLabel(item);
                const hasChildren = item.children && item.children.length > 0;

                return (
                  <li key={item.id} className="flex flex-col gap-1.5">
                    <a
                      href={item.url}
                      onClick={(e) => e.preventDefault()}
                      className="text-xs font-bold text-foreground/90 hover:text-primary transition-colors flex items-center gap-2 group cursor-pointer"
                    >
                      <span className="size-1.5 rounded-full bg-primary/40 group-hover:bg-primary transition-colors shrink-0" />
                      <span className="truncate">{label}</span>
                      {item.target === "_blank" && (
                        <ExternalLink className="size-3 opacity-60 shrink-0" />
                      )}
                    </a>

                    {/* Sub items indented in footer column */}
                    {hasChildren && (
                      <ul className="ms-3 flex flex-col gap-1.5 border-s-2 border-primary/20 ps-3 mt-1">
                        {item.children?.map((child) => {
                          const childLabel = getItemLabel(child);
                          return (
                            <li key={child.id}>
                              <a
                                href={child.url}
                                onClick={(e) => e.preventDefault()}
                                className="text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer"
                              >
                                <span className="size-1 rounded-full bg-border shrink-0" />
                                <span className="truncate">{childLabel}</span>
                                {child.target === "_blank" && (
                                  <ExternalLink className="size-2.5 opacity-60" />
                                )}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

