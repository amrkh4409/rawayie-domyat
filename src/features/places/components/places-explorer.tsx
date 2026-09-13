"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { List, Map as MapIcon, MapPinOff, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { usePlaces } from "../hooks/use-places";
import { usePlaceCategories } from "../hooks/use-place-categories";
import { useUserLocation } from "../hooks/use-user-location";
import type { PlaceFlatView } from "@/types/api/place";
import type { Locale } from "@/types/api/enums";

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
  const places = placesData?.items || [];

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

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Title Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
          {t("subtitle")}
        </p>
      </div>

      {/* Control Bar: Search + GPS + Category Filters */}
      <div className="flex flex-col gap-4">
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
      </div>

      {/* Result Count and Stats */}
      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span>
          {t("placesCount", { count: places.length })}
          {selectedCategory && ` - ${selectedCategory.name}`}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
          >
            <RotateCcw className="size-3" />
            <span>{t("resetFilters")}</span>
          </button>
        )}
      </div>

      {/* Main Grid: Split List + Map on Desktop */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Left/Sidebar: List of Places */}
        <div
          className={cn(
            "flex flex-col gap-4 md:col-span-5 lg:col-span-5 xl:col-span-4",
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
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-10 text-center">
              <MapPinOff className="size-12 text-muted-foreground/50" />
              <h3 className="font-bold text-foreground">{t("noPlacesFound")}</h3>
              <p className="max-w-xs text-xs text-muted-foreground">
                {t("noPlacesDesc")}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>{t("resetFilters")}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 md:max-h-[calc(100vh-280px)] md:overflow-y-auto md:pe-1">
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
            </div>
          )}
        </div>

        {/* Right/Main: Interactive Leaflet Map */}
        <div
          className={cn(
            "relative md:col-span-7 lg:col-span-7 xl:col-span-8",
            mobileView === "list" ? "hidden md:block" : "block",
          )}
        >
          <div className="sticky top-20 h-[520px] md:h-[calc(100vh-260px)] w-full rounded-2xl overflow-hidden border border-border/80 shadow-md">
            <PlaceMap
              places={places}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              userLocation={userLocation}
              className="size-full"
            />

            {/* Floating Preview Card when a place is selected */}
            {selectedPlace && (
              <div className="absolute bottom-4 start-4 end-4 z-20 flex justify-center pointer-events-none">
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
          className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/95 px-5 py-2.5 text-xs font-bold text-foreground shadow-xl backdrop-blur-md hover:bg-background transition-transform active:scale-95 cursor-pointer"
        >
          {mobileView === "list" ? (
            <>
              <MapIcon className="size-4 text-primary" />
              <span>{t("showMap")}</span>
            </>
          ) : (
            <>
              <List className="size-4 text-primary" />
              <span>{t("showList")}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
