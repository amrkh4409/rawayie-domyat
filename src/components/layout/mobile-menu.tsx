"use client";

import {
  ChevronDown,
  FolderOpen,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Link } from "@/i18n/navigation";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

import { useHeaderCategories } from "./use-header-categories";

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  const t = useTranslations("common");
  const locale = useLocale();
  const { user } = useSession();
  const { categories } = useHeaderCategories();
  const [articlesOpen, setArticlesOpen] = useState(false);

  const close = () => {
    onOpenChange(false);
    setArticlesOpen(false);
  };

  useEffect(() => {
    const handler = () => {
      if (window.innerWidth >= 1024) {
        onOpenChange(false);
      }
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [onOpenChange]);

  return (
    <div
      className={cn(
        "lg:hidden overflow-hidden transition-all duration-300 ease-in-out border-b bg-background/95 backdrop-blur-md",
        open ? "max-h-[85vh] overflow-y-auto opacity-100 shadow-xl" : "max-h-0 opacity-0 pointer-events-none"
      )}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1">
        {/* Home Link */}
        <Link
          href="/"
          onClick={close}
          className="text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors block text-foreground"
        >
          {t("nav.home")}
        </Link>

        {/* Articles & Categories Accordion */}
        <div>
          <button
            type="button"
            onClick={() => setArticlesOpen((prev) => !prev)}
            aria-expanded={articlesOpen}
            className="w-full flex items-center justify-between text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors text-foreground"
          >
            <span>{t("nav.articles")}</span>
            <ChevronDown
              size={18}
              className={cn(
                "transition-transform duration-200 text-muted-foreground",
                articlesOpen && "rotate-180"
              )}
            />
          </button>

          <div
            className={cn(
              "overflow-hidden transition-all duration-200 ease-in-out bg-accent/30 rounded-xl mx-1",
              articlesOpen ? "max-h-[1000px] py-1 mb-1" : "max-h-0"
            )}
          >
            <div className="flex flex-col gap-0.5 py-1">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  onClick={close}
                  className="text-sm py-2 px-4 text-muted-foreground hover:text-primary transition-colors flex flex-col items-start gap-0.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-primary/40" />
                    <span className="font-semibold text-foreground">{category.name}</span>
                  </div>
                  {category.description && (
                    <span className="text-[11px] text-muted-foreground/70 ps-4">
                      {category.description}
                    </span>
                  )}
                </Link>
              ))}

              <Link
                href="/articles"
                onClick={close}
                className="text-sm font-semibold py-2 px-4 text-primary hover:text-primary/80 transition-colors flex items-center gap-2"
              >
                <span>{t("viewAll")}</span>
                <span>({t("nav.articles")})</span>
              </Link>

              <Link
                href="/categories"
                onClick={close}
                className="text-sm font-semibold py-2 px-4 text-primary hover:text-primary/80 transition-colors flex items-center gap-2"
              >
                <FolderOpen className="size-3.5 shrink-0" />
                <span>{t("nav.categories")}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Places Link */}
        <Link
          href="/places"
          onClick={close}
          className="text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors block text-foreground"
        >
          {t("nav.places")}
        </Link>

        {/* Map Link */}
        <Link
          href="/map"
          onClick={close}
          className="text-base font-semibold py-3 px-3 rounded-xl hover:bg-accent transition-colors block text-foreground"
        >
          {t("nav.map")}
        </Link>

        {/* User authenticated block or Login button */}
        {user ? (
          <div className="pt-3 pb-1 flex flex-col gap-2 px-1 border-t border-border/40 mt-1">
            {user.role !== "USER" && (
              <Link
                href="/studio/articles"
                onClick={close}
                className="w-full text-center bg-primary text-primary-foreground py-2.5 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity block"
              >
                {t("nav.myArticles")}
              </Link>
            )}
          </div>
        ) : (
          <div className="pt-3 pb-1 sm:hidden px-1 border-t border-border/40 mt-1">
            <Link
              href="/login"
              onClick={close}
              className="w-full block text-center bg-primary text-primary-foreground py-3 rounded-full text-base font-semibold hover:opacity-90 transition-opacity"
            >
              {t("nav.login")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}