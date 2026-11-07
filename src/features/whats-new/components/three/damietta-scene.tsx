"use client";

import { Suspense, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { Compass, MapPin } from "lucide-react";

import type { PlaceFlatView } from "@/types/api/place";
import {
  DAMIETTA_3D_REGIONS,
  decluster3DPlaces,
  projectLngLatTo3D,
  type DamiettaRegionId,
  type DamiettaScrollState,
} from "./damietta-geo-projection";
import { SceneLighting } from "./scene-lighting";
import { Terrain } from "./terrain";
import { CityBuildings } from "./city-buildings";
import { Roads } from "./roads";
import { LocationMarkers } from "./location-markers";
import { LocationHighlight } from "./location-highlight";
import { ScrollCameraController } from "./scroll-camera-controller";

interface DamiettaSceneProps {
  scrollState: React.RefObject<DamiettaScrollState>;
  places: PlaceFlatView[];
  activeRegionId: DamiettaRegionId;
  regionLabels: Record<DamiettaRegionId, { name: string; subtitle: string }>;
  selectedPlace: PlaceFlatView | null;
  onSelectPlace: (place: PlaceFlatView) => void;
  onSelectRegion: (regionId: DamiettaRegionId) => void;
  isDark: boolean;
  isMobile: boolean;
  fallbackText: string;
}

function checkWebGLAvailable(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

export default function DamiettaScene({
  scrollState,
  places,
  activeRegionId,
  regionLabels,
  selectedPlace,
  onSelectPlace,
  onSelectRegion,
  isDark,
  isMobile,
  fallbackText,
}: DamiettaSceneProps) {
  const [dpr, setDpr] = useState<number>(isMobile ? 1.25 : 1.5);
  const webglAvailable = useMemo(() => checkWebGLAvailable(), []);

  // De-cluster 3D places so nearby coordinates in Central Damietta never collide
  const declusteredPlaces = useMemo(
    () => decluster3DPlaces(places, 28, 0.88),
    [places],
  );

  const topFeaturedPlaces = useMemo(
    () => declusteredPlaces.slice(0, 8),
    [declusteredPlaces],
  );

  const selectedPlaceWorldPos: [number, number, number] | null = useMemo(() => {
    if (!selectedPlace) return null;
    const match = declusteredPlaces.find(
      (d) => d.place.id === selectedPlace.id,
    );
    if (match) return [match.x, match.y, match.z];
    return projectLngLatTo3D(
      selectedPlace.longitude,
      selectedPlace.latitude,
      0.38,
    );
  }, [selectedPlace, declusteredPlaces]);

  if (!webglAvailable) {
    return (
      <div className="relative flex size-full flex-col items-center justify-center bg-gradient-to-b from-background via-primary/5 to-background p-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary mb-3">
          <Compass className="size-7" />
        </div>
        <p className="max-w-md text-xs sm:text-sm font-semibold text-muted-foreground">
          {fallbackText}
        </p>
      </div>
    );
  }

  return (
    <div className="relative size-full select-none">
      <Canvas
        shadows={!isMobile}
        dpr={dpr}
        camera={{
          position: [0, 11.2, 16.5],
          fov: isMobile ? 44 : 36,
          near: 0.5,
          far: 90,
        }}
        gl={{
          antialias: !isMobile,
          powerPreference: "high-performance",
          alpha: false,
        }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr(isMobile ? 1.5 : 2)}
          onDecline={() => setDpr(1)}
        />
        <AdaptiveDpr pixelated />

        <SceneLighting isDark={isDark} isMobile={isMobile} />

        <ScrollCameraController
          scrollState={scrollState}
          selectedPlaceWorldPos={selectedPlaceWorldPos}
          isMobile={isMobile}
        />

        <Suspense fallback={null}>
          <Terrain scrollState={scrollState} isDark={isDark} />
          <CityBuildings
            scrollState={scrollState}
            isDark={isDark}
            isMobile={isMobile}
          />
          <Roads scrollState={scrollState} isDark={isDark} />
          <LocationMarkers
            declusteredPlaces={declusteredPlaces}
            scrollState={scrollState}
            selectedPlaceId={selectedPlace?.id ?? null}
            onSelectPlace={onSelectPlace}
            isDark={isDark}
          />
          <LocationHighlight
            scrollState={scrollState}
            activeRegionId={activeRegionId}
            declusteredPlaces={declusteredPlaces}
            selectedPlace={selectedPlace}
            onSelectRegion={onSelectRegion}
          />
        </Suspense>
      </Canvas>

      {/* Projected 3D Labels Overlay (Main React root) */}
      <div
        dir="ltr"
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      >
        {/* 1. Regional Identity Badges */}
        {DAMIETTA_3D_REGIONS.map((region) => {
          const isActive = region.id === activeRegionId;
          const label = regionLabels[region.id];
          return (
            <button
              key={region.id}
              id={`damietta-3d-region-${region.id}`}
              type="button"
              onClick={() => onSelectRegion(region.id)}
              style={{
                opacity: 0,
                transform: "translate3d(-9999px, -9999px, 0)",
              }}
              className={`group absolute top-0 start-0 flex flex-col items-center cursor-pointer select-none whitespace-nowrap will-change-transform ${
                isActive ? "z-20" : "z-10"
              }`}
            >
              <div
                className={`flex flex-col items-center gap-0.5 rounded-xl border px-2.5 py-1 backdrop-blur-xl transition-all duration-300 ${
                  isActive
                    ? "border-primary/80 bg-background/95 dark:bg-card/95 text-foreground shadow-lg shadow-primary/25 scale-105"
                    : "border-border/70 bg-background/85 dark:bg-card/85 text-muted-foreground hover:text-foreground shadow-sm hover:scale-102"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`size-2 rounded-full ${isActive ? "animate-pulse" : ""}`}
                    style={{ backgroundColor: region.color }}
                  />
                  <span className="text-[11px] font-extrabold tracking-tight">
                    {label?.name}
                  </span>
                </div>
                {isActive && label?.subtitle && (
                  <span
                    className="text-[9px] font-semibold"
                    style={{ color: region.color }}
                  >
                    {label.subtitle}
                  </span>
                )}
              </div>
              <span
                className="-mt-1 size-2 rotate-45 border-e border-b"
                style={{
                  backgroundColor: isDark ? "#0f172a" : "#ffffff",
                  borderColor: isActive
                    ? region.color
                    : "rgba(148,163,184,0.35)",
                }}
              />
            </button>
          );
        })}

        {/* 2. De-Clustered Featured Place Floating Cards */}
        {topFeaturedPlaces.map((item) => (
          <button
            key={item.place.id}
            id={`damietta-3d-place-${item.place.id}`}
            type="button"
            onClick={() => onSelectPlace(item.place)}
            style={{
              opacity: 0,
              transform: "translate3d(-9999px, -9999px, 0)",
            }}
            className="group absolute top-0 start-0 z-15 flex flex-col items-center cursor-pointer select-none whitespace-nowrap will-change-transform"
          >
            <div className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/95 dark:bg-card/95 px-2 py-0.5 text-foreground shadow-md backdrop-blur-md transition-transform hover:scale-105">
              <span
                className="size-2 rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: item.color }}
              />
              <span className="max-w-[130px] truncate text-[10px] font-bold">
                {item.place.name}
              </span>
            </div>
            <span
              className="-mt-1 size-1.5 rotate-45 border-e border-b border-border/80"
              style={{
                backgroundColor: isDark ? "#0f172a" : "#ffffff",
              }}
            />
          </button>
        ))}

        {/* 3. Active Selected Place Callout Card */}
        <div
          id="damietta-3d-selected-place"
          style={{ opacity: 0, transform: "translate3d(-9999px, -9999px, 0)" }}
          className="pointer-events-none absolute top-0 start-0 z-30 flex flex-col items-center whitespace-nowrap will-change-transform"
        >
          {selectedPlace && (
            <>
              <div className="flex flex-col items-center gap-0.5 rounded-xl border border-primary/70 bg-background/95 dark:bg-card/95 px-3 py-1.5 shadow-xl backdrop-blur-2xl">
                <div className="flex items-center gap-1.5">
                  <span
                    className="flex size-4 items-center justify-center rounded-md text-white shadow-xs"
                    style={{
                      backgroundColor:
                        selectedPlace.category?.color || "#2563eb",
                    }}
                  >
                    <MapPin className="size-2.5" />
                  </span>
                  <span className="text-xs font-extrabold text-foreground">
                    {selectedPlace.name}
                  </span>
                </div>
                {selectedPlace.category?.name && (
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {selectedPlace.category.name}
                  </span>
                )}
              </div>
              <span
                className="-mt-1 size-2 rotate-45 border-e border-b border-primary/70"
                style={{
                  backgroundColor: isDark ? "#0f172a" : "#ffffff",
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
