"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { List, Map as MapIcon, MapPinOff, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { usePlaces } from "../hooks/use-places";
import { usePlaceCategories } from "../hooks/use-place-categories";
import { useUserLocation } from "../hooks/use-user-location";
import type { PlaceFlatView } from "@/types/api/place";
import type { Locale } from "@/types/api/enums";
import { isStationOrStandardPlace } from "@/features/map/utils/transport-filter";

import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { PlaceCard } from "./place-card";
import { PlaceCardSkeleton } from "./place-card-skeleton";
import { PlaceFilterBar } from "./place-filter-bar";
import { PlaceSearchBar } from "./place-search-bar";
import { PlaceMap } from "./place-map";
import { PlacePreviewCard } from "./place-preview-card";

export function PlacesExplorer() {
  const t = useTranslations("places");
  const uiLocale = useLocale();
  const locale = uiLocale.toUpperCase() as Locale;
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  // Search & Filter State
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | undefined>();
  const [selectedPlace, setSelectedPlace] = useState<PlaceFlatView | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  // Geolocation
  const {
    location: userLocation,
    loading: isLocating,
    error: locationError,
    requestLocation,
    clearLocation,
  } = useUserLocation();

  // Categories query
  const { data: categoriesData } = usePlaceCategories(locale);
  const categories = categoriesData?.items || [];

  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.slug === selectedCategorySlug);
  }, [categories, selectedCategorySlug]);

  // Debounce search update
  const triggerDebouncedSearch = useDebouncedCallback((val: string) => {
    setDebouncedSearch(val);
  }, 350);

  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    triggerDebouncedSearch(val);
  };

  // Places query
  const placesQueryParams = useMemo(() => {
    return {
      locale,
      categoryId: selectedCategory?.id,
      search: debouncedSearch.trim() || undefined,
      near: userLocation
        ? `${userLocation.latitude},${userLocation.longitude}`
        : undefined,
      limit: 100,
    };
  }, [locale, selectedCategory?.id, debouncedSearch, userLocation]);

  const { data: placesData, isLoading: isPlacesLoading } = usePlaces(placesQueryParams);
  const rawPlaces = placesData?.items || [];
  const places = useMemo(() => {
    return rawPlaces.filter((p) => isStationOrStandardPlace(p));
  }, [rawPlaces]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategorySlug(undefined);
    setSelectedPlace(null);
    clearLocation();
  };

  const hasActiveFilters = Boolean(
    debouncedSearch || selectedCategorySlug || userLocation,
  );

  // Synchronize: when a place is selected from map marker, smoothly scroll to it in list
  useEffect(() => {
    if (!selectedPlace || !listContainerRef.current) return;
    const cardEl = listContainerRef.current.querySelector(
      `[data-place-id="${selectedPlace.id}"]`,
    );
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedPlace]);

  return (
    <div className="flex flex-col gap-6">
      {/* Control Bar: Search + Category Filters with GSAP FadeInUp */}
      <FadeInUp delay={0.05} className="space-y-4">
        <PlaceSearchBar
          searchQuery={searchInput}
          onSearchChange={handleSearchChange}
          isLocating={isLocating}
          hasLocation={Boolean(userLocation)}
          locationError={locationError}
          onRequestLocation={requestLocation}
          onClearLocation={clearLocation}
        />

        <PlaceFilterBar
          categories={categories}
          selectedCategorySlug={selectedCategorySlug}
          onSelectCategory={(slug) => {
            setSelectedCategorySlug(slug);
            setSelectedPlace(null);
          }}
        />
      </FadeInUp>

      {/* Result Count and Quick Filter Actions */}
      <FadeInUp delay={0.1}>
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
          <div className="flex items-center gap-2">
            <span>{t("placesCount", { count: places.length })}</span>
            {selectedCategory && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                {selectedCategory.name}
              </span>
            )}
            {debouncedSearch && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                &ldquo;{debouncedSearch}&rdquo;
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-primary hover:underline cursor-pointer font-bold"
            >
              <RotateCcw className="size-3" />
              <span>{t("resetFilters")}</span>
            </button>
          )}
        </div>
      </FadeInUp>

      {/* Main Grid: Split List + Map on Desktop */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
        {/* Left Column: List of Place Cards with GSAP StaggerContainer */}
        <div
          ref={listContainerRef}
          className={cn(
            "flex flex-col gap-4 md:col-span-5 lg:col-span-5 xl:col-span-5",
            mobileView === "map" ? "hidden md:flex" : "flex",
          )}
        >
          {isPlacesLoading ? (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <PlaceCardSkeleton key={i} />
              ))}
            </div>
          ) : places.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/80 bg-card/50 p-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <MapPinOff className="size-7" />
              </div>
              <h3 className="font-bold font-heading text-lg text-foreground">
                {t("noPlacesFound")}
              </h3>
              <p className="max-w-xs text-xs text-muted-foreground leading-relaxed">
                {t("noPlacesDesc")}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>{t("resetFilters")}</span>
                </button>
              )}
            </div>
          ) : (
            <StaggerContainer
              stagger={0.06}
              duration={0.5}
              className="flex flex-col gap-3.5 md:max-h-[calc(100vh-220px)] md:overflow-y-auto md:pe-2 scrollbar-thin"
            >
              {places.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  isSelected={selectedPlace?.id === place.id}
                  onSelect={(p) => {
                    setSelectedPlace(p);
                    if (window.innerWidth < 768) {
                      setMobileView("map");
                    }
                  }}
                />
              ))}
            </StaggerContainer>
          )}
        </div>

        {/* Right Column: Interactive Leaflet Map */}
        <div
          className={cn(
            "relative md:col-span-7 lg:col-span-7 xl:col-span-7",
            mobileView === "list" ? "hidden md:block" : "block",
          )}
        >
          <div className="sticky top-20 h-[520px] md:h-[calc(100vh-220px)] w-full rounded-3xl overflow-hidden border border-border/80 shadow-lg bg-card">
            <PlaceMap
              places={places}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              userLocation={userLocation}
              className="size-full"
            />

            {/* Floating Preview Card when a place is selected on the map */}
            {selectedPlace && (
              <div className="absolute bottom-4 start-4 end-4 z-30 flex justify-center pointer-events-none">
                <div className="pointer-events-auto w-full max-w-sm">
                  <PlacePreviewCard
                    place={selectedPlace}
                    onClose={() => setSelectedPlace(null)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Mobile Toggle Button (List <-> Map) */}
      <div className="fixed bottom-6 start-1/2 -translate-x-1/2 z-40 md:hidden">
        <button
          type="button"
          onClick={() => setMobileView((v) => (v === "list" ? "map" : "list"))}
          className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/95 px-6 py-3 text-xs font-bold text-foreground shadow-2xl backdrop-blur-md hover:bg-background transition-transform active:scale-95 cursor-pointer"
        >
          {mobileView === "list" ? (
            <>
              <MapIcon className="size-4 text-primary" />
              <span>{t("showMap")}</span>
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                {places.length}
              </span>
            </>
          ) : (
            <>
              <List className="size-4 text-primary" />
              <span>{t("showList")}</span>
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                {places.length}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
