"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDown,
  Compass,
  Layers,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import { DAMIETTA_CENTER } from "@/config/map";
import { usePlaces } from "@/features/places/hooks/use-places";
import { usePlaceCategories } from "@/features/places/hooks/use-place-categories";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/theme-provider";
import type { Locale } from "@/types/api/enums";
import type { PlaceFlatView } from "@/types/api/place";
import {
  DAMIETTA_3D_REGIONS,
  type DamiettaRegionId,
  type DamiettaScrollState,
} from "./three/damietta-geo-projection";
import { Stage4InteractiveMap } from "./stage4-interactive-map";

gsap.registerPlugin(ScrollTrigger);

const DamiettaSceneClient = dynamic(() => import("./three/damietta-scene"), {
  ssr: false,
});

export function WhatsNewView() {
  const uiLocale = useLocale();
  const locale = uiLocale.toUpperCase() as Locale;
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const isMobile = useMediaQuery("(max-width: 768px)");

  const t = useTranslations("whatsNew");
  const s1T = useTranslations("whatsNew.stage1");
  const s2T = useTranslations("whatsNew.stage2");
  const s3T = useTranslations("whatsNew.stage3");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const threeTrackRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const stage4AnchorRef = useRef<HTMLDivElement | null>(null);

  // Shared mutable scroll state read by Three.js useFrame at 60fps
  const scrollStateRef = useRef<DamiettaScrollState>({
    progress: 0,
    introReveal: 0.35,
    tourProgress: 0,
    mapHandoff: 0,
    activeRegionIndex: 0,
    manualRegionId: null,
    selectedPlaceId: null,
  });

  const [activeRegionId, setActiveRegionId] =
    useState<DamiettaRegionId>("centralDamietta");
  const [selectedPlace, setSelectedPlace] = useState<PlaceFlatView | null>(
    null,
  );
  const [activeStageNum, setActiveStageNum] = useState<1 | 2 | 3>(1);

  // Fetch real places and categories from backend
  const { data: placesData } = usePlaces({ locale, limit: 100 });
  const places = useMemo(() => placesData?.items || [], [placesData?.items]);

  const { data: categoriesData } = usePlaceCategories(locale);
  const categories = useMemo(
    () => categoriesData?.items || [],
    [categoriesData?.items],
  );

  const totalPlaces = placesData?.total || places.length || 24;
  const totalCategories =
    categoriesData?.total || categories.length || 8;

  // Build localized region metadata from messages
  const regionLabels = useMemo<
    Record<DamiettaRegionId, { name: string; subtitle: string; desc: string }>
  >(
    () => ({
      centralDamietta: {
        name: s2T("regions.centralDamietta.name"),
        subtitle: s2T("regions.centralDamietta.subtitle"),
        desc: s2T("regions.centralDamietta.desc"),
      },
      rasElBar: {
        name: s2T("regions.rasElBar.name"),
        subtitle: s2T("regions.rasElBar.subtitle"),
        desc: s2T("regions.rasElBar.desc"),
      },
      ezbetElBorg: {
        name: s2T("regions.ezbetElBorg.name"),
        subtitle: s2T("regions.ezbetElBorg.subtitle"),
        desc: s2T("regions.ezbetElBorg.desc"),
      },
      newDamietta: {
        name: s2T("regions.newDamietta.name"),
        subtitle: s2T("regions.newDamietta.subtitle"),
        desc: s2T("regions.newDamietta.desc"),
      },
      shata: {
        name: s2T("regions.shata.name"),
        subtitle: s2T("regions.shata.subtitle"),
        desc: s2T("regions.shata.desc"),
      },
    }),
    [s2T],
  );

  // Match real places closest to each Damietta region
  const placesByRegion = useMemo(() => {
    const map: Record<DamiettaRegionId, PlaceFlatView[]> = {
      centralDamietta: [],
      rasElBar: [],
      ezbetElBorg: [],
      newDamietta: [],
      shata: [],
    };

    places.forEach((place) => {
      let bestId: DamiettaRegionId = "centralDamietta";
      let bestDist = Infinity;
      DAMIETTA_3D_REGIONS.forEach((r) => {
        const dLng = place.longitude - r.coords[0];
        const dLat = place.latitude - r.coords[1];
        const d = dLng * dLng + dLat * dLat;
        if (d < bestDist) {
          bestDist = d;
          bestId = r.id;
        }
      });
      if (map[bestId].length < 3) {
        map[bestId].push(place);
      }
    });

    return map;
  }, [places]);

  // GSAP ScrollTrigger orchestration for Stages 01–03
  useGSAP(
    () => {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (prefersReduced) {
        scrollStateRef.current.introReveal = 1;
        scrollStateRef.current.progress = 0.35;
        return;
      }

      // Initial entrance reveal of terrain & buildings on load
      gsap.to(scrollStateRef.current, {
        introReveal: 1,
        duration: 1.8,
        ease: "power3.out",
      });

      // Master scrubbed ScrollTrigger across the 3D narrative track
      ScrollTrigger.create({
        trigger: threeTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          const s = scrollStateRef.current;
          s.progress = p;
          s.introReveal = Math.min(1, 0.45 + p * 2.5);
          s.tourProgress = Math.max(0, Math.min(1, (p - 0.22) / 0.5));
          s.mapHandoff = Math.max(0, Math.min(1, (p - 0.75) / 0.25));

          // Release manual region lock when user scrolls significantly
          if (Math.abs(self.getVelocity()) > 120) {
            s.manualRegionId = null;
          }

          // Update active stage badge
          const nextStage: 1 | 2 | 3 = p < 0.22 ? 1 : p < 0.72 ? 2 : 3;
          setActiveStageNum((prev) => (prev === nextStage ? prev : nextStage));

          // Update active region during Stage 02
          if (p >= 0.2 && p <= 0.74 && !s.manualRegionId) {
            const idx = Math.min(
              DAMIETTA_3D_REGIONS.length - 1,
              Math.max(
                0,
                Math.floor(((p - 0.22) / 0.5) * DAMIETTA_3D_REGIONS.length),
              ),
            );
            s.activeRegionIndex = idx;
            const targetId = DAMIETTA_3D_REGIONS[idx].id;
            setActiveRegionId((prev) => (prev === targetId ? prev : targetId));
          }

          // Smoothly scale/fade canvas during final Stage 03 handoff to Stage 04
          if (canvasWrapperRef.current) {
            const handoff = s.mapHandoff;
            canvasWrapperRef.current.style.opacity = String(
              1 - handoff * 0.35,
            );
          }
        },
      });
    },
    { scope: rootRef },
  );

  const handleSelectRegion = (regionId: DamiettaRegionId) => {
    const idx = DAMIETTA_3D_REGIONS.findIndex((r) => r.id === regionId);
    scrollStateRef.current.manualRegionId = regionId;
    scrollStateRef.current.activeRegionIndex = idx >= 0 ? idx : 0;
    setSelectedPlace(null);
    setActiveRegionId(regionId);
  };

  const handleSelectPlace3D = (place: PlaceFlatView) => {
    scrollStateRef.current.selectedPlaceId = place.id;
    setSelectedPlace(place);
  };

  const scrollToStage4 = () => {
    stage4AnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main
      ref={rootRef}
      className="relative flex w-full min-h-screen flex-col bg-background text-foreground selection:bg-primary/20"
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          STAGES 01 – 03: PINNED 3D DAMIETTA WORLD + SCROLLING STORYTELLING
      ═══════════════════════════════════════════════════════════════════════ */}
      <div ref={threeTrackRef} className="relative w-full">
        {/* ── STICKY FULL-VIEWPORT 3D SCENE ── */}
        <div
          ref={canvasWrapperRef}
          className="sticky top-0 h-[100dvh] w-full overflow-hidden z-0"
        >
          <DamiettaSceneClient
            scrollState={scrollStateRef}
            places={places}
            activeRegionId={activeRegionId}
            regionLabels={regionLabels}
            selectedPlace={selectedPlace}
            onSelectPlace={handleSelectPlace3D}
            onSelectRegion={handleSelectRegion}
            isDark={isDark}
            isMobile={isMobile}
            fallbackText={t("webglFallback")}
          />

          {/* Subtle top & bottom vignette gradients for editorial legibility */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-background/80 via-background/25 to-transparent"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background/90 via-background/30 to-transparent"
            aria-hidden
          />

          {/* ── FLOATING 3D HUD BAR (Region Selector & Stage Progress) ── */}
          <div className="pointer-events-none absolute inset-x-4 top-20 sm:top-22 z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            {/* Stage Progress Indicator Pill */}
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/20 dark:border-white/10 bg-background/80 dark:bg-card/80 px-3.5 py-1.5 text-xs font-bold backdrop-blur-xl shadow-md">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              <span>0{activeStageNum} / 04</span>
              <span className="h-3 w-px bg-border" />
              <span className="text-muted-foreground font-mono text-[11px] dir-ltr">
                {DAMIETTA_CENTER[1].toFixed(3)}°N {DAMIETTA_CENTER[0].toFixed(3)}°E
              </span>
            </div>

            {/* Interactive 3D Region Quick-Jump Pills */}
            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 scrollbar-none">
              {DAMIETTA_3D_REGIONS.map((r) => {
                const isActive = activeRegionId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRegion(r.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-all backdrop-blur-xl cursor-pointer",
                      isActive
                        ? "border-primary/50 bg-primary text-primary-foreground shadow-sm"
                        : "border-white/20 dark:border-white/10 bg-background/75 dark:bg-card/75 text-foreground hover:bg-background",
                    )}
                  >
                    <span
                      className="size-1.5 rounded-full"
                      style={{
                        backgroundColor: isActive ? "#ffffff" : r.color,
                      }}
                    />
                    <span>{regionLabels[r.id]?.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── SELECTED 3D PLACE FLOATING QUICK ACTION BAR ── */}
          {selectedPlace && (
            <div className="pointer-events-none absolute inset-x-4 bottom-6 z-20 flex justify-center">
              <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-primary/40 bg-background/95 dark:bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-3">
                <div className="flex flex-col text-start">
                  <span className="text-xs font-extrabold text-foreground">
                    {selectedPlace.name}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {selectedPlace.category?.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={scrollToStage4}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <MapPin className="size-3.5" />
                  <span>{s3T("step4Action")}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── FOREGROUND SCROLLING STORYTELLING OVERLAYS ── */}
        <div className="relative z-10 -mt-[100dvh] flex flex-col pointer-events-none">
          {/* ───────────────────────────────────────────────────────────
              STAGE 01 — 3D INTRODUCTION ("دمياط... كلها أقرب ليك.")
          ─────────────────────────────────────────────────────────── */}
          <section
            className="flex min-h-[105dvh] w-full flex-col items-center justify-between px-4 pt-36 pb-12 sm:px-6"
            aria-label={s1T("headline")}
          >
            <div className="pointer-events-auto flex max-w-3xl flex-col items-center text-center rounded-3xl border border-white/20 dark:border-white/10 bg-background/70 dark:bg-card/65 p-6 sm:p-10 backdrop-blur-2xl shadow-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1 text-xs font-bold text-primary">
                <Compass className="size-3.5" />
                <span>{s1T("badge")}</span>
              </div>

              <h1 className="font-heading text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.14]">
                {s1T("headline")}
              </h1>

              <p className="mt-4 max-w-2xl text-base sm:text-xl text-muted-foreground leading-relaxed">
                {s1T("supporting")}
              </p>

              {/* Real Backend Statistics */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <div className="flex items-center gap-2 rounded-2xl border border-white/20 dark:border-white/10 bg-background/80 px-3.5 py-2">
                  <MapPin className="size-4 text-primary" />
                  <span className="text-sm font-extrabold font-mono text-foreground">
                    +{totalPlaces}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s1T("statsPlaces")}
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-white/20 dark:border-white/10 bg-background/80 px-3.5 py-2">
                  <Sparkles className="size-4 text-primary" />
                  <span className="text-sm font-extrabold font-mono text-foreground">
                    +{totalCategories}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s1T("statsCategories")}
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-white/20 dark:border-white/10 bg-background/80 px-3.5 py-2">
                  <Navigation className="size-4 text-primary" />
                  <span className="text-sm font-extrabold font-mono text-foreground">
                    5
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s1T("statsRegions")}
                  </span>
                </div>
              </div>
            </div>

            {/* Scroll Down Prompt */}
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <span className="rounded-full border border-white/15 bg-background/75 px-3.5 py-1 text-xs font-bold text-foreground backdrop-blur-xl">
                {s1T("scrollPrompt")}
              </span>
              <div className="flex size-9 items-center justify-center rounded-full border border-primary/30 bg-background/80 text-primary backdrop-blur-xl">
                <ArrowDown className="size-4 animate-bounce" />
              </div>
            </div>
          </section>

          {/* ───────────────────────────────────────────────────────────
              STAGE 02 — EXPLORE DAMIETTA IN 3D ("اكتشف مدينتك من منظور جديد.")
          ─────────────────────────────────────────────────────────── */}
          <section
            className="mx-auto flex w-full max-w-7xl flex-col gap-20 px-4 py-16 sm:px-6 lg:px-8"
            aria-label={s2T("headline")}
          >
            {/* Stage 02 Intro Card */}
            <div className="pointer-events-auto max-w-xl rounded-3xl border border-white/25 dark:border-white/10 bg-background/85 dark:bg-card/85 p-6 sm:p-8 backdrop-blur-2xl shadow-xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Compass className="size-3.5" />
                <span>{s2T("badge")}</span>
              </div>
              <h2 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
                {s2T("headline")}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                {s2T("supporting")}
              </p>
            </div>

            {/* 5 Regional Camera Stop Cards */}
            {DAMIETTA_3D_REGIONS.map((region, idx) => {
              const info = regionLabels[region.id];
              const regionPlaces = placesByRegion[region.id] || [];
              const isEven = idx % 2 === 0;

              return (
                <div
                  key={region.id}
                  className={cn(
                    "flex w-full min-h-[48dvh] items-center",
                    isEven ? "justify-start" : "justify-end",
                  )}
                >
                  <div
                    onClick={() => handleSelectRegion(region.id)}
                    className={cn(
                      "pointer-events-auto flex w-full max-w-md flex-col gap-3.5 rounded-3xl border p-6 backdrop-blur-2xl transition-all duration-300 cursor-pointer",
                      activeRegionId === region.id
                        ? "border-primary/50 bg-background/90 dark:bg-card/90 shadow-2xl ring-2 ring-primary/20"
                        : "border-white/20 dark:border-white/10 bg-background/75 dark:bg-card/75 hover:bg-background/90",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold text-white"
                        style={{ backgroundColor: region.color }}
                      >
                        0{idx + 1} • {info.subtitle}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground dir-ltr">
                        {region.coords[1].toFixed(4)}°N,{" "}
                        {region.coords[0].toFixed(4)}°E
                      </span>
                    </div>

                    <h3 className="font-heading text-2xl font-extrabold text-foreground">
                      {info.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {info.desc}
                    </p>

                    {/* Real Places in this Region from Backend */}
                    {regionPlaces.length > 0 && (
                      <div className="pt-2 border-t border-border/60 flex flex-col gap-1.5">
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {s2T("placesInRegion")}:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {regionPlaces.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectPlace3D(p);
                              }}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                                selectedPlace?.id === p.id
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background/80 text-foreground hover:border-primary/50",
                              )}
                            >
                              <MapPin className="size-3 text-primary shrink-0" />
                              <span className="truncate max-w-[180px]">
                                {p.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* ───────────────────────────────────────────────────────────
              STAGE 03 — DISCOVER HOW THE MAP WORKS ("اكتشف الأماكن بنفسك.")
              3D-to-Real-Map Transition
          ─────────────────────────────────────────────────────────── */}
          <section
            className="mx-auto flex min-h-[90dvh] w-full max-w-6xl flex-col items-center justify-center px-4 py-20 sm:px-6"
            aria-label={s3T("headline")}
          >
            <div className="pointer-events-auto flex w-full flex-col items-center text-center rounded-3xl border border-white/25 dark:border-white/10 bg-background/88 dark:bg-card/88 p-6 sm:p-12 backdrop-blur-3xl shadow-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-secondary/35 bg-secondary/15 px-3.5 py-1 text-xs font-bold text-secondary-foreground dark:text-secondary">
                <Layers className="size-3.5" />
                <span>{s3T("badge")}</span>
              </div>

              <h2 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
                {s3T("headline")}
              </h2>

              <p className="mt-3 max-w-2xl text-sm sm:text-lg text-muted-foreground leading-relaxed">
                {s3T("supporting")}
              </p>

              {/* 5 Core Capabilities Preview Grid */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full text-start">
                {[
                  {
                    badge: s3T("step1Badge"),
                    title: s3T("step1Title"),
                    desc: s3T("step1Desc"),
                    icon: Navigation,
                  },
                  {
                    badge: s3T("step2Badge"),
                    title: s3T("step2Title"),
                    desc: s3T("step2Desc"),
                    icon: Layers,
                  },
                  {
                    badge: s3T("step3Badge"),
                    title: s3T("step3Title"),
                    desc: s3T("step3Desc"),
                    icon: MapPin,
                  },
                  {
                    badge: s3T("step4Badge"),
                    title: s3T("step4Title"),
                    desc: s3T("step4Desc"),
                    icon: Compass,
                  },
                  {
                    badge: s3T("step5Badge"),
                    title: s3T("step5Title"),
                    desc: s3T("step5Desc"),
                    icon: Search,
                  },
                  {
                    badge: s3T("step6Badge"),
                    title: s3T("step6Title"),
                    desc: s3T("step6Desc"),
                    icon: Sparkles,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.badge}
                      className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-background/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-primary">
                          {item.badge}
                        </span>
                        <Icon className="size-4 text-primary" />
                      </div>
                      <h3 className="font-heading text-sm sm:text-base font-bold text-foreground">
                        {item.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={scrollToStage4}
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-xs sm:text-sm font-extrabold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/95 transition-all cursor-pointer"
              >
                <span>{s3T("transitionLabel")}</span>
                <ArrowDown className="size-4 animate-bounce" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Anchor for Stage 04 */}
      <div ref={stage4AnchorRef} className="h-0 w-full" aria-hidden />

      {/* ═══════════════════════════════════════════════════════════════════════
          STAGE 04 — INTERACTIVE REAL MAP EXPERIENCE ("جربها بنفسك.")
      ═══════════════════════════════════════════════════════════════════════ */}
      <Stage4InteractiveMap
        places={places}
        categories={categories}
        initialSelectedPlaceId={selectedPlace?.id ?? null}
      />
    </main>
  );
}
