"use client";

import { BookOpen, ChevronDown, FolderOpen } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import { useHeaderCategories } from "./use-header-categories";

const PILL_CLASSES =
  "inline-flex h-9 w-max items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors [touch-action:manipulation] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const CARD_CLASSES =
  "group flex w-full items-center gap-3 rounded-xl p-3 leading-none select-none no-underline transition-colors duration-200 hover:bg-accent/80 hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function isActive(pathname: string, prefix: string): boolean {
  if (prefix === "/") return pathname === "/";
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

function CategoryDot() {
  return (
    <span
      className="grid size-5 shrink-0 place-items-center rounded-md bg-primary/5 transition-[background-color,transform] duration-300 group-hover:scale-110 group-hover:bg-primary/10"
      aria-hidden
    >
      <span className="size-1.5 rounded-full bg-primary/30 transition-colors group-hover:bg-primary" />
    </span>
  );
}

/**
 * Old Navbar port — center pill cluster. "المقالات" reuses the old project's
 * category-card dropdown theme (dot icon + title + description, accent hover)
 * but is fed by the live GET /categories API instead of hardcoded slugs. The
 * menu opens on hover like the old Radix NavigationMenu; cards/footer are
 * plain links (deterministic styling, the Content div closes itself).
 */
export function DesktopNavigation({
  searchOpen,
}: {
  searchOpen: boolean;
}) {
  const t = useTranslations("common");
  const uiLocale = useLocale();
  const pathname = usePathname();
  const { categories, isLoading } = useHeaderCategories();

  const [open, setOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openMenu() {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setOpen(true);
  }

  function scheduleClose() {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
    }
    hoverTimer.current = setTimeout(() => {
      setOpen(false);
    }, 250);
  }

  const close = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setOpen(false);
  };
  const articlesActive = isActive(pathname, "/articles");

  return (
    <nav
      aria-label={t("nav.label")}
      className={cn(
        "hidden flex-1 items-center justify-center",
        searchOpen ? "lg:hidden xl:flex" : "lg:flex",
      )}
    >
      <ul className="flex items-center gap-1">
        <li>
          <Link
            href="/"
            aria-current={isActive(pathname, "/") ? "page" : undefined}
            className={cn(
              PILL_CLASSES,
              isActive(pathname, "/")
                ? "bg-primary/10 text-primary"
                : "text-foreground hover:bg-accent",
            )}
          >
            {t("nav.home")}
          </Link>
        </li>

        <li
          className="relative"
          onMouseEnter={openMenu}
          onMouseLeave={scheduleClose}
        >
          <DropdownMenu
              open={open}
              onOpenChange={setOpen}
              modal={false}
              dir={uiLocale === "ar" ? "rtl" : "ltr"}
            >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-current={articlesActive ? "page" : undefined}
                className={cn(
                  PILL_CLASSES,
                  "group cursor-pointer",
                  open || articlesActive
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-accent",
                )}
              >
                {t("nav.articles")}
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none",
                    open && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              onMouseEnter={openMenu}
              onMouseLeave={scheduleClose}
              className="w-[min(440px,80vw)] p-3"
            >
              <DropdownMenuLabel className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("nav.articles")}
              </DropdownMenuLabel>

              {isLoading ? (
                <div className="space-y-1" aria-hidden>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 rounded-xl" />
                  ))}
                </div>
              ) : categories.length > 0 ? (
                <ul className="grid grid-cols-1 gap-1">
                  {categories.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={`/categories/${category.slug}`}
                        onClick={close}
                        className={CARD_CLASSES}
                      >
                        <CategoryDot />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                            {category.name}
                          </span>
                          {category.description ? (
                            <span className="line-clamp-1 text-[11px] leading-tight text-muted-foreground/70 transition-colors group-hover:text-muted-foreground">
                              {category.description}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul>
                  <li>
                    <Link
                      href="/categories"
                      onClick={close}
                      className={CARD_CLASSES}
                    >
                      <CategoryDot />
                      {t("nav.categories")}
                    </Link>
                  </li>
                </ul>
              )}

              <Separator className="my-2" />

              <div className="flex flex-col gap-0.5">
                <Link
                  href="/articles"
                  onClick={close}
                  className="group flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <BookOpen className="size-4" aria-hidden />
                  <span>{t("nav.articles")}</span>
                  <span className="ms-auto text-xs font-medium text-muted-foreground">
                    {t("viewAll")}
                  </span>
                </Link>

                <Link
                  href="/categories"
                  onClick={close}
                  className="group flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <FolderOpen className="size-4" aria-hidden />
                  <span>{t("nav.categories")}</span>
                  <span className="ms-auto text-xs font-medium text-muted-foreground">
                    {t("viewAll")}
                  </span>
                </Link>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </li>

        <li>
          <Link
            href="/places"
            aria-current={isActive(pathname, "/places") ? "page" : undefined}
            className={cn(
              PILL_CLASSES,
              isActive(pathname, "/places")
                ? "bg-primary/10 text-primary"
                : "text-foreground hover:bg-accent",
            )}
          >
            {t("nav.places")}
          </Link>
        </li>

        <li>
          <Link
            href="/map"
            aria-current={isActive(pathname, "/map") ? "page" : undefined}
            className={cn(
              PILL_CLASSES,
              isActive(pathname, "/map")
                ? "bg-primary/10 text-primary"
                : "text-foreground hover:bg-accent",
            )}
          >
            {t("nav.map")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
