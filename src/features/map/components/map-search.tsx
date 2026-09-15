"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Locate, LocateFixed, MapPin, Route, Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import type { TransportRouteFlatView } from "@/types/api/transport";
import { useTransportRoutes } from "../hooks/use-transport-routes";
import { getCategorySvg } from "./place-marker-element";

interface MapSearchProps {
  places: PlaceFlatView[];
  onSelectPlace: (place: PlaceFlatView) => void;
  onSelectRoute?: (routeSlug: string) => void;
  isLocating?: boolean;
  hasLocation?: boolean;
  onRequestLocation?: () => void;
  onClearLocation?: () => void;
  className?: string;
}

export function MapSearch({
  places,
  onSelectPlace,
  onSelectRoute,
  isLocating,
  hasLocation,
  onRequestLocation,
  onClearLocation,
  className,
}: MapSearchProps) {
  const t = useTranslations("map");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Search transit routes
  const trimmedQuery = query.trim();
  const { data: routesData } = useTransportRoutes({
    search: trimmedQuery.length >= 2 ? trimmedQuery : undefined,
    locale,
    limit: 5,
  });
  const transitRoutes = useMemo(() => {
    if (trimmedQuery.length < 2) return [];
    return routesData?.items || [];
  }, [trimmedQuery, routesData?.items]);

  // Filter matching suggestions
  const suggestions = useMemo(() => {
    if (!trimmedQuery) return [];

    return places
      .filter((place) => {
        const nameMatch = place.name?.toLowerCase().includes(trimmedQuery.toLowerCase());
        const descMatch = place.shortDescription?.toLowerCase().includes(trimmedQuery.toLowerCase());
        const addrMatch = place.address?.toLowerCase().includes(trimmedQuery.toLowerCase());
        const catMatch = place.category?.name?.toLowerCase().includes(trimmedQuery.toLowerCase());
        return nameMatch || descMatch || addrMatch || catMatch;
      })
      .slice(0, 5);
  }, [places, trimmedQuery]);

  // Click outside to close suggestion dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (place: PlaceFlatView) => {
    onSelectPlace(place);
    setQuery(place.name || "");
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleSelectRoute = (route: TransportRouteFlatView) => {
    onSelectRoute?.(route.slug);
    setQuery(route.name || "");
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || (suggestions.length === 0 && transitRoutes.length === 0)) return;

    const totalItems = suggestions.length + transitRoutes.length;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < totalItems - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : totalItems - 1));
    } else if (e.key === "Enter" && highlightedIndex >= 0) {
      e.preventDefault();
      if (highlightedIndex < suggestions.length) {
        handleSelect(suggestions[highlightedIndex]);
      } else {
        const routeIdx = highlightedIndex - suggestions.length;
        if (transitRoutes[routeIdx]) {
          handleSelectRoute(transitRoutes[routeIdx]);
        }
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const hasAnyResults = suggestions.length > 0 || transitRoutes.length > 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex flex-col w-full max-w-md pointer-events-auto z-30",
        className,
      )}
    >
      <div className="relative flex items-center gap-2">
        {/* Input Bar */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setHighlightedIndex(-1);
            }}
            onFocus={() => {
              if (query.trim()) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="h-11 w-full rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 pe-10 ps-10 text-xs sm:text-sm font-medium text-foreground placeholder:text-muted-foreground/70 shadow-none backdrop-blur-xl transition-all focus-visible:border-primary/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setIsOpen(false);
              }}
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
              "inline-flex h-11 shrink-0 items-center justify-center rounded-2xl border px-3 text-xs font-bold shadow-none backdrop-blur-xl transition-all cursor-pointer",
              hasLocation
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-white/20 dark:border-white/10 bg-background/70 text-muted-foreground hover:text-foreground hover:bg-background/85",
              isLocating && "opacity-75 cursor-wait",
            )}
          >
            {isLocating ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : hasLocation ? (
              <LocateFixed className="size-4 text-primary" />
            ) : (
              <Locate className="size-4 text-primary/80" />
            )}
          </button>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {isOpen && query.trim() && (
        <div className="absolute top-13 inset-x-0 overflow-hidden rounded-2xl border border-white/20 dark:border-white/10 bg-background/80 p-2 shadow-none backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 max-h-80 overflow-y-auto">
          {hasAnyResults ? (
            <div className="flex flex-col gap-2">
              {/* Places Section */}
              {suggestions.length > 0 && (
                <div>
                  <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                    {t("allPlaces")}
                  </div>
                  <ul className="flex flex-col gap-1" role="listbox">
                    {suggestions.map((place, index) => {
                      const isHighlighted = index === highlightedIndex;
                      const color = place.category?.color || "#0075ff";
                      return (
                        <li
                          key={place.id}
                          role="option"
                          aria-selected={isHighlighted}
                          onClick={() => handleSelect(place)}
                          className={cn(
                            "flex items-center gap-3 rounded-xl p-2 transition-colors cursor-pointer text-start select-none",
                            isHighlighted ? "bg-accent text-accent-foreground" : "hover:bg-accent/70",
                          )}
                        >
                          <div
                            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: color }}
                          >
                            <div
                              className="size-3.5 flex items-center justify-center"
                              dangerouslySetInnerHTML={{
                                __html: getCategorySvg(place.category?.icon),
                              }}
                            />
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold text-foreground">
                                {place.name}
                              </span>
                              <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                                {place.category?.name}
                              </span>
                            </div>
                            {place.address && (
                              <span className="line-clamp-1 text-[11px] text-muted-foreground/80">
                                {place.address}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Transit Routes Section */}
              {transitRoutes.length > 0 && (
                <div className={suggestions.length > 0 ? "border-t border-white/10 pt-2" : ""}>
                  <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Route className="size-3" />
                    <span>{t("transitRoutes")}</span>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {transitRoutes.map((r, index) => {
                      const globalIndex = suggestions.length + index;
                      const isHighlighted = globalIndex === highlightedIndex;
                      return (
                        <li
                          key={r.id}
                          role="option"
                          aria-selected={isHighlighted}
                          onClick={() => handleSelectRoute(r)}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl p-2 transition-colors cursor-pointer text-start select-none border border-transparent",
                            isHighlighted
                              ? "bg-accent text-accent-foreground border-primary/20"
                              : "hover:bg-accent/70",
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="size-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: r.color || "#0075ff" }}
                            />
                            <div className="flex flex-col min-w-0">
                              <span className="truncate text-xs font-bold text-foreground">
                                {r.name}
                              </span>
                              <span className="truncate text-[10px] text-muted-foreground">
                                {r.origin.name} &rarr; {r.destination.name}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                            {r.fare !== null && r.fare !== undefined && (
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {r.fare} {r.currency}
                              </span>
                            )}
                            <span className="text-primary font-bold">&rarr;</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <MapPin className="size-6 text-muted-foreground/40 mb-1" />
              <p className="text-xs font-bold text-foreground">{t("noResults")}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xs leading-relaxed">
                {t("noResultsDesc")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
