"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Old Navbar port — round magnifier pill that expands into an inline search
 * input. No invented suggestion API: submitting navigates to the real
 * /search?q= route (SearchForm owns the debounced backend query).
 */
export function HeaderSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("common");
  const router = useRouter();
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  // Desktop-only autofocus (WIG: avoid autoFocus on touch) + close on
  // Escape / click-outside — same interactions as the old search.
  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
    function onPointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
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
  }, [open, close]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    if (!query) return;
    router.push(`/search?q=${encodeURIComponent(query)}`);
    setValue("");
    close();
  }

  return (
    <div ref={containerRef} className="flex shrink-0 items-center gap-1.5">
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
            ? "w-full sm:w-56 md:w-72 lg:w-80 max-w-[calc(100vw-140px)] sm:max-w-none"
            : "w-0 overflow-hidden opacity-0 pointer-events-none",
        )}
      >
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t("nav.searchPlaceholder")}
          aria-label={t("nav.searchPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          dir="auto"
          className={cn(
            "h-9 w-full rounded-full border bg-card/90 px-4 text-sm text-foreground shadow-xs outline-none transition-colors duration-300 placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/20",
            open
              ? "border-primary/30 opacity-100 ring-1 ring-primary/20"
              : "border-border opacity-0",
          )}
        />
      </form>
    </div>
  );
}