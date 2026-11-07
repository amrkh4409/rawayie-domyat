"use client";

import { useGSAP } from "@gsap/react";
import { ArrowUpRight, BookOpen, ChevronDown, FolderOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import { useHeaderCategories } from "../../use-header-categories";
import { NAV_EASE, dur, gsap } from "../navbar-motion";

const OPEN_DELAY = 70;
const CLOSE_DELAY = 220;

interface ArticlesMegaMenuProps {
  label: string;
  active: boolean;
  triggerClassName: (state: { open: boolean; active: boolean }) => string;
  panelClassName?: string;
  align?: "start" | "center";
  /** Visual tone of the panel content. */
  tone?: "glass" | "editorial" | "minimal";
  onOpenChange?: (open: boolean) => void;
}

/**
 * Accessible disclosure (button + region) with hover intent for mouse users,
 * click/tap for touch, full keyboard support (Enter/Space, Escape, focus-out).
 * Shared by all three looks; each passes its own trigger/panel styling.
 */
export function ArticlesMegaMenu({
  label,
  active,
  triggerClassName,
  panelClassName,
  align = "start",
  tone = "glass",
  onOpenChange,
}: ArticlesMegaMenuProps) {
  const t = useTranslations("common");
  const { categories, isLoading } = useHeaderCategories();
  const [open, setOpenState] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRun = useRef(true);

  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => clearTimer, []);

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    clearTimer();
    timer.current = setTimeout(() => setOpen(true), OPEN_DELAY);
  };

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    clearTimer();
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
  };

  const onBlur = (event: FocusEvent) => {
    if (!root.current?.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  };

  const close = () => {
    clearTimer();
    setOpen(false);
  };

  useGSAP(
    () => {
      const panel = root.current?.querySelector<HTMLElement>("[data-mega-panel]");
      if (!panel) return;
      const items = panel.querySelectorAll<HTMLElement>("[data-mega-item]");

      if (firstRun.current) {
        firstRun.current = false;
        gsap.set(panel, { autoAlpha: 0 });
        return;
      }

      if (open) {
        gsap
          .timeline({ defaults: { overwrite: "auto" } })
          .fromTo(
            panel,
            { autoAlpha: 0, y: -10, scale: 0.97, filter: "blur(4px)" },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
              duration: dur(0.45),
              ease: NAV_EASE.out,
              clearProps: "filter",
            },
          )
          .fromTo(
            items,
            { autoAlpha: 0, y: 10 },
            {
              autoAlpha: 1,
              y: 0,
              duration: dur(0.4),
              ease: NAV_EASE.soft,
              stagger: dur(0.035),
            },
            "-=0.32",
          );
      } else {
        gsap.to(panel, {
          autoAlpha: 0,
          y: -6,
          scale: 0.985,
          duration: dur(0.2),
          ease: NAV_EASE.in,
          overwrite: "auto",
        });
      }
    },
    { dependencies: [open, isLoading, categories.length], scope: root },
  );

  const cardClass = cn(
    "group/item relative flex items-start gap-3 rounded-2xl p-3 outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/50",
    tone === "editorial"
      ? "hover:bg-foreground/[0.04]"
      : tone === "minimal"
        ? "hover:bg-accent"
        : "border border-border/40 dark:border-white/10 bg-background/50 dark:bg-white/[0.03] backdrop-blur-sm hover:border-primary/25 hover:bg-primary/[0.07] dark:hover:border-white/20 dark:hover:bg-white/[0.08]",
  );

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          clearTimer();
          setOpen(!open);
        }}
        className={triggerClassName({ open, active })}
      >
        <span className="relative z-10">{label}</span>
        <ChevronDown
          className={cn(
            "relative z-10 size-3.5 opacity-60 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none",
            open && "rotate-180 opacity-100",
          )}
          aria-hidden
        />
      </button>

      <div
        id={panelId}
        data-mega-panel
        role="region"
        aria-label={label}
        className={cn(
          "invisible absolute top-full z-50 mt-3 w-[min(560px,92vw)] origin-top p-3 opacity-0",
          // hover bridge across the gap
          "before:absolute before:inset-x-0 before:-top-3 before:h-3 before:content-['']",
          align === "center"
            ? "start-1/2 -translate-x-1/2 rtl:translate-x-1/2"
            : "start-0",
          panelClassName,
        )}
      >
        <p
          data-mega-item
          className={cn(
            "px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.18em]",
            tone === "glass"
              ? "text-muted-foreground dark:text-slate-400"
              : "text-muted-foreground",
          )}
        >
          {t("nav.browseCategories")}
        </p>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2" aria-hidden>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton
                key={i}
                className={cn(
                  "h-16 rounded-2xl",
                  tone === "glass" && "bg-muted/70 dark:bg-white/[0.08]",
                )}
              />
            ))}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {categories.map((category, index) => (
              <li key={category.id} data-mega-item>
                <Link
                  href={`/categories/${category.slug}`}
                  onClick={close}
                  className={cardClass}
                >
                  <span
                    className={cn(
                      "mt-0.5 font-mono text-[10px] font-bold tabular-nums transition-colors group-hover/item:text-primary",
                      tone === "glass"
                        ? "text-primary/70 dark:text-primary/70"
                        : "text-primary/50",
                    )}
                    aria-hidden
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span
                      className={cn(
                        "truncate text-sm font-semibold transition-colors",
                        tone === "glass"
                          ? "text-foreground dark:text-slate-100 group-hover/item:text-primary"
                          : "text-foreground group-hover/item:text-primary",
                      )}
                    >
                      {category.name}
                    </span>
                    {category.description ? (
                      <span
                        className={cn(
                          "line-clamp-1 text-xs leading-snug transition-colors",
                          tone === "glass"
                            ? "text-muted-foreground dark:text-slate-400 group-hover/item:text-foreground dark:group-hover/item:text-slate-300"
                            : "text-muted-foreground",
                        )}
                      >
                        {category.description}
                      </span>
                    ) : null}
                  </span>
                  <ArrowUpRight
                    className="mt-0.5 size-3.5 shrink-0 -translate-x-1 translate-y-1 text-primary opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:translate-y-0 group-hover/item:opacity-100 rtl:-scale-x-100 rtl:translate-x-1"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div
          data-mega-item
          className={cn(
            "mt-2 grid grid-cols-2 gap-2 border-t pt-3",
            tone === "glass"
              ? "border-border/60 dark:border-white/10"
              : "border-border/60",
          )}
        >
          <Link
            href="/articles"
            onClick={close}
            className={cn(
              "group/foot flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50",
              tone === "glass"
                ? "border border-border/40 dark:border-white/10 bg-background/40 dark:bg-white/[0.02] backdrop-blur-sm hover:border-primary/25 hover:bg-primary/[0.07] dark:hover:border-white/20 dark:hover:bg-white/[0.08]"
                : "hover:bg-primary/[0.07]",
            )}
          >
            <BookOpen className="size-4" aria-hidden />
            <span>{t("nav.articles")}</span>
            <span
              className={cn(
                "ms-auto text-xs font-medium transition-transform duration-300 group-hover/foot:-translate-x-0.5 rtl:group-hover/foot:translate-x-0.5",
                tone === "glass"
                  ? "text-muted-foreground dark:text-slate-400"
                  : "text-muted-foreground",
              )}
            >
              {t("viewAll")}
            </span>
          </Link>
          <Link
            href="/categories"
            onClick={close}
            className={cn(
              "group/foot flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50",
              tone === "glass"
                ? "border border-border/40 dark:border-white/10 bg-background/40 dark:bg-white/[0.02] backdrop-blur-sm hover:border-primary/25 hover:bg-primary/[0.07] dark:hover:border-white/20 dark:hover:bg-white/[0.08]"
                : "hover:bg-primary/[0.07]",
            )}
          >
            <FolderOpen className="size-4" aria-hidden />
            <span>{t("nav.categories")}</span>
            <span
              className={cn(
                "ms-auto text-xs font-medium transition-transform duration-300 group-hover/foot:-translate-x-0.5 rtl:group-hover/foot:translate-x-0.5",
                tone === "glass"
                  ? "text-muted-foreground dark:text-slate-400"
                  : "text-muted-foreground",
              )}
            >
              {t("viewAll")}
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

