"use client";

import { Loader2, Locate, LocateFixed, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

interface PlaceSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isLocating?: boolean;
  hasLocation?: boolean;
  locationError?: string | null;
  onRequestLocation?: () => void;
  onClearLocation?: () => void;
  className?: string;
}

export function PlaceSearchBar({
  searchQuery,
  onSearchChange,
  isLocating,
  hasLocation,
  locationError,
  onRequestLocation,
  onClearLocation,
  className,
}: PlaceSearchBarProps) {
  const t = useTranslations("places");

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", className)}>
      <div className="relative flex w-full items-center gap-2.5">
        {/* Search Input Box */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors"
            aria-hidden
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-11 w-full rounded-2xl border border-border/80 bg-background/90 pe-10 ps-10 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/20 shadow-2xs backdrop-blur-xs transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer transition-colors"
              aria-label={t("clearSearch")}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* GPS Near Me Button */}
        {onRequestLocation && (
          <button
            type="button"
            onClick={hasLocation ? onClearLocation : onRequestLocation}
            disabled={isLocating}
            title={hasLocation ? t("clearLocation") : t("nearMe")}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl border px-4 text-xs font-bold transition-all duration-200 cursor-pointer shadow-2xs",
              hasLocation
                ? "border-primary bg-primary/10 text-primary hover:bg-primary/15 ring-2 ring-primary/20"
                : "border-border/80 bg-background/90 text-muted-foreground hover:border-primary/50 hover:text-foreground backdrop-blur-xs",
              isLocating && "opacity-75 cursor-wait",
            )}
          >
            {isLocating ? (
              <>
                <Loader2 className="size-4 animate-spin text-primary" />
                <span className="hidden sm:inline">{t("locating")}</span>
              </>
            ) : hasLocation ? (
              <>
                <LocateFixed className="size-4 text-primary" />
                <span className="hidden sm:inline">{t("nearMe")}</span>
                <X className="size-3 ms-0.5 text-primary/70 hover:text-primary" />
              </>
            ) : (
              <>
                <Locate className="size-4 text-primary/80" />
                <span className="hidden sm:inline">{t("nearMe")}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Geolocation feedback / error message */}
      {locationError && (
        <p className="text-xs text-destructive ps-1">
          {t("locationError")} ({locationError})
        </p>
      )}
    </div>
  );
}
