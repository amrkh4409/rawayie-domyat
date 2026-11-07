"use client";

import { ArrowLeft, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Responsive Header Search:
 * - Desktop (>= 640px): sleek expanding inline search pill that preserves layout.
 * - Mobile (< 640px): full-width header takeover bar with back arrow, autofocus,
 *   clear button, and dimmed tap-to-dismiss backdrop to prevent navbar crowding.
 *
 * Opt-in props (defaults keep the original behaviour):
 * - `takeover`: use the full-width takeover bar at every breakpoint.
 * - `portal`: render the takeover into document.body so it escapes ancestor
 *   transforms / backdrop-filters (which would otherwise trap `position: fixed`).
 */
export function HeaderSearch({
  open,
  onOpenChange,
  takeover = false,
  portal = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  takeover?: boolean;
  portal?: boolean;
}) {
  const t = useTranslations("common");
  const router = useRouter();
  const [value, setValue] = useState("");

  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  // Autofocus input on open (desktop & mobile)
  useEffect(() => {
    if (!open) return;

    const isDesktop =
      !takeover &&
      (typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(min-width: 640px)").matches
        : false);

    if (isDesktop) {
      desktopInputRef.current?.focus();
    } else {
      const timer = setTimeout(() => {
        mobileInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, takeover]);

  // Handle click-outside on desktop and Escape key on both
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const isDesktop =
        !takeover &&
        (typeof window !== "undefined" && typeof window.matchMedia === "function"
          ? window.matchMedia("(min-width: 640px)").matches
          : false);

      if (
        isDesktop &&
        desktopContainerRef.current &&
        !desktopContainerRef.current.contains(event.target as Node)
      ) {
        close();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close, takeover]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    if (!query) return;
    router.push(`/search?q=${encodeURIComponent(query)}`);
    setValue("");
    close();
  }

  const renderOverlay = (node: React.ReactNode) =>
    portal && typeof document !== "undefined"
      ? createPortal(node, document.body)
      : node;

  return (
    <>
      {/* ── Mobile Trigger Button (< 640px) ─────────────────────────── */}
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-label={open ? t("nav.searchClose") : t("nav.searchOpen")}
        aria-expanded={open}
        className={cn(
          "shrink-0 p-2 rounded-full text-sm font-semibold transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          !takeover && "sm:hidden",
          open
            ? "bg-primary text-primary-foreground hover:opacity-90"
            : "bg-accent text-accent-foreground",
        )}
      >
        <Search className="size-4" aria-hidden />
      </button>

      {/* ── Mobile Full-Width Takeover Bar (< 640px) ───────────────── */}
      {open ? renderOverlay(
        <div className={takeover ? undefined : "sm:hidden"}>
          {/* Tap-to-dismiss dimmed backdrop below header */}
          <div
            role="presentation"
            aria-hidden="true"
            onClick={close}
            className="fixed inset-0 top-16 z-40 bg-background/60 backdrop-blur-xs transition-opacity duration-200"
          />

          {/* Full-width header overlay */}
          <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-2 border-b border-border/60 bg-background/95 px-3 backdrop-blur-md animate-in fade-in slide-in-from-top-1 duration-200">
            <button
              type="button"
              onClick={close}
              aria-label={t("nav.back")}
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:scale-95"
            >
              <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden />
            </button>

            <form
              role="search"
              aria-label={t("nav.search")}
              onSubmit={handleSubmit}
              className={cn(
                "relative flex flex-1 items-center",
                takeover && "mx-auto max-w-2xl",
              )}
            >
              <Search
                className="pointer-events-none absolute start-3.5 size-4 text-muted-foreground"
                aria-hidden
              />
              <input
                ref={mobileInputRef}
                type="search"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={t("nav.searchPlaceholder")}
                aria-label={t("nav.searchPlaceholder")}
                autoComplete="off"
                spellCheck={false}
                dir="auto"
                className="h-10 w-full rounded-full border border-primary/30 bg-muted/50 ps-10 pe-10 text-base text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
              />
              {value ? (
                <button
                  type="button"
                  onClick={() => {
                    setValue("");
                    mobileInputRef.current?.focus();
                  }}
                  aria-label={t("nav.clearSearch")}
                  className="absolute end-2.5 flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:scale-90"
                >
                  <X className="size-4" aria-hidden />
                </button>
              ) : null}
            </form>
          </div>
        </div>
      ) : null}

      {/* ── Desktop Trigger & Expanding Form (>= 640px) ─────────────── */}
      {takeover ? null : (
      <div
        ref={desktopContainerRef}
        className="hidden shrink-0 items-center gap-1.5 sm:flex"
      >
        <button
          type="button"
          onClick={() => onOpenChange(!open)}
          aria-label={open ? t("nav.searchClose") : t("nav.searchOpen")}
          aria-expanded={open}
          className={cn(
            "shrink-0 p-2 rounded-full text-sm font-semibold transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            open
              ? "bg-primary text-primary-foreground hover:opacity-90"
              : "bg-accent text-accent-foreground",
          )}
        >
          <Search className="size-4" aria-hidden />
        </button>

        <form
          role="search"
          aria-label={t("nav.search")}
          onSubmit={handleSubmit}
          className={cn(
            "relative transition-[width,opacity] duration-300 ease-in-out motion-reduce:transition-none",
            open
              ? "w-56 md:w-72 lg:w-80 opacity-100"
              : "w-0 overflow-hidden opacity-0 pointer-events-none",
          )}
        >
          <input
            ref={desktopInputRef}
            type="search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={t("nav.searchPlaceholder")}
            aria-label={t("nav.searchPlaceholder")}
            autoComplete="off"
            spellCheck={false}
            dir="auto"
            className={cn(
              "h-9 w-full rounded-full border bg-card/90 ps-4 pe-8 text-sm text-foreground shadow-xs outline-none transition-colors duration-300 placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/20",
              open
                ? "border-primary/30 opacity-100 ring-1 ring-primary/20"
                : "border-border opacity-0",
            )}
          />
          {open && value ? (
            <button
              type="button"
              onClick={() => {
                setValue("");
                desktopInputRef.current?.focus();
              }}
              aria-label={t("nav.clearSearch")}
              className="absolute end-2 top-1/2 -translate-y-1/2 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          ) : null}
        </form>
      </div>
      )}
    </>
  );
}
