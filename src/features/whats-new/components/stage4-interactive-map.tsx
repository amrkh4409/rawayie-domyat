"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { DAMIETTA_PRESETS, type DamiettaPresetKey } from "@/config/map";
import { MapContainer } from "@/features/map/components/map-container";
import type { MapShowcaseCommand } from "@/features/map/components/map-view";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";
import type { PlaceCategoryView } from "@/types/api/place-category";

interface Stage4InteractiveMapProps {
  places: PlaceFlatView[];
  categories: PlaceCategoryView[];
  initialSelectedPlaceId?: string | null;
}

export function Stage4InteractiveMap({
  places,
  categories,
  initialSelectedPlaceId,
}: Stage4InteractiveMapProps) {
  const s3T = useTranslations("whatsNew.stage3");
  const s4T = useTranslations("whatsNew.stage4");
  const mapT = useTranslations("map");

  const sectionRef = useRef<HTMLElement | null>(null);
  const [shouldMountMap, setShouldMountMap] = useState(false);
  const [command, setCommand] = useState<MapShowcaseCommand | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | undefined>(
    undefined,
  );
  const [activePreset, setActivePreset] =
    useState<DamiettaPresetKey>("centralDamietta");
  const [activeStep, setActiveStep] = useState<number>(1);

  const [verified, setVerified] = useState({
    pan: false,
    zoom: false,
    marker: false,
    details: false,
    filter: false,
    search: false,
  });

  // Lazy-load the real Mapbox GL instance when approaching Stage 04
  useEffect(() => {
    if (!sectionRef.current || shouldMountMap) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldMountMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px" },
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [shouldMountMap]);

  // If user selected a 3D marker earlier, focus it on the real map when mounted
  useEffect(() => {
    if (!shouldMountMap || !initialSelectedPlaceId) return;
    queueMicrotask(() => {
      setCommand({ type: "selectPlace", placeId: initialSelectedPlaceId });
    });
  }, [shouldMountMap, initialSelectedPlaceId]);

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (prefersReduced) return;

      gsap.from(".s4-reveal-header", {
        opacity: 0,
        y: 32,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      });

      gsap.from(".s4-real-map-shell", {
        opacity: 0,
        scale: 0.95,
        y: 36,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".s4-real-map-shell",
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      });
    },
    { scope: sectionRef },
  );

  const handleUserInteraction = (
    type: "pan" | "zoom" | "marker" | "filter" | "search" | "style",
  ) => {
    setVerified((prev) => {
      switch (type) {
        case "pan":
          return { ...prev, pan: true };
        case "zoom":
        case "style":
          return { ...prev, zoom: true };
        case "marker":
          return { ...prev, marker: true, details: true };
        case "filter":
          return { ...prev, filter: true };
        case "search":
          return { ...prev, search: true };
        default:
          return prev;
      }
    });
  };

  const handlePresetClick = (presetKey: DamiettaPresetKey) => {
    setActivePreset(presetKey);
    const preset = DAMIETTA_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setCommand({
      type: "flyToPreset",
      presetKey,
      coords: preset.coords,
      zoom: preset.zoom,
      pitch: preset.pitch,
    });
    setVerified((prev) => ({ ...prev, pan: true }));
  };

  const samplePlace = places[0];
  const sampleCategory = categories[0];

  const handleCapabilityTrigger = (stepNum: number) => {
    setActiveStep(stepNum);
    switch (stepNum) {
      case 1: {
        const preset =
          DAMIETTA_PRESETS.find((p) => p.key === "rasElBar") ||
          DAMIETTA_PRESETS[1];
        setActivePreset(preset.key);
        setCommand({
          type: "flyToPreset",
          presetKey: preset.key,
          coords: preset.coords,
          zoom: 14.5,
          pitch: 35,
        });
        setVerified((prev) => ({ ...prev, pan: true }));
        break;
      }
      case 2:
        setCommand({ type: "toggle3D", is3D: true });
        setVerified((prev) => ({ ...prev, zoom: true }));
        break;
      case 3:
      case 4:
        if (samplePlace) {
          setCommand({ type: "selectPlace", placeId: samplePlace.id });
          setVerified((prev) => ({ ...prev, marker: true, details: true }));
        }
        break;
      case 5:
        if (sampleCategory) {
          setActiveCategory(sampleCategory.id);
          setCommand({
            type: "selectCategory",
            categoryId: sampleCategory.id,
          });
          setVerified((prev) => ({ ...prev, filter: true }));
        }
        break;
      case 6:
        setActiveCategory(undefined);
        setCommand({ type: "resetView" });
        setVerified((prev) => ({ ...prev, search: true }));
        break;
    }
  };

  const interactiveSteps = [
    {
      num: 1,
      badge: s3T("step1Badge"),
      title: s3T("step1Title"),
      desc: s3T("step1Desc"),
      action: s3T("step1Action"),
      isDone: verified.pan,
      icon: Navigation,
    },
    {
      num: 2,
      badge: s3T("step2Badge"),
      title: s3T("step2Title"),
      desc: s3T("step2Desc"),
      action: s3T("step2Action"),
      isDone: verified.zoom,
      icon: Layers,
    },
    {
      num: 3,
      badge: s3T("step3Badge"),
      title: s3T("step3Title"),
      desc: s3T("step3Desc"),
      action: s3T("step3Action"),
      isDone: verified.marker,
      icon: MapPin,
    },
    {
      num: 4,
      badge: s3T("step4Badge"),
      title: s3T("step4Title"),
      desc: s3T("step4Desc"),
      action: s3T("step4Action"),
      isDone: verified.details,
      icon: Maximize2,
    },
    {
      num: 5,
      badge: s3T("step5Badge"),
      title: s3T("step5Title"),
      desc: s3T("step5Desc"),
      action: s3T("step5Action"),
      isDone: verified.filter,
      icon: Sparkles,
    },
    {
      num: 6,
      badge: s3T("step6Badge"),
      title: s3T("step6Title"),
      desc: s3T("step6Desc"),
      action: s3T("step6Action"),
      isDone: verified.search,
      icon: Search,
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="stage-04-real-map"
      className="relative w-full px-4 py-16 sm:px-6 lg:px-8 md:py-24"
      aria-label={s4T("headline")}
    >
      <div className="mx-auto max-w-7xl flex flex-col gap-10">
        {/* Stage 04 Header */}
        <div className="s4-reveal-header flex flex-col items-center text-center max-w-3xl mx-auto">
          <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary">
            <Compass className="size-4" />
            <span>{s4T("badge")}</span>
          </div>

          <h2 className="font-heading text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground">
            {s4T("headline")}
          </h2>

          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            {s4T("supporting")}
          </p>

          {/* Regional Preset Pills for Instant Real-Map FlyTo */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {DAMIETTA_PRESETS.map((preset) => {
              const isSelected = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handlePresetClick(preset.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    isSelected
                      ? "border-primary/50 bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "border-white/20 dark:border-white/10 bg-card/70 text-foreground hover:bg-card",
                  )}
                >
                  <MapPin className="size-3.5" />
                  <span>{mapT(preset.key)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive Split Grid: Real Mapbox GL + Interactive Capability Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Real Interactive Mapbox Instance (8 cols on desktop) */}
          <div className="s4-real-map-shell lg:col-span-8 w-full">
            <div className="relative h-[56dvh] sm:h-[66dvh] lg:h-[76dvh] w-full overflow-hidden rounded-3xl border border-white/25 dark:border-white/10 bg-muted/40 shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
              {shouldMountMap ? (
                <MapContainer
                  showcaseMode
                  externalCommand={command}
                  onUserInteraction={handleUserInteraction}
                  overrideCategoryId={activeCategory}
                  onSelectCategoryOverride={setActiveCategory}
                  className="size-full"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-muted/30">
                  <Compass className="size-8 text-primary animate-spin" />
                </div>
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-between px-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                {s3T("interactiveNotice")}
              </span>
              <Link
                href="/map"
                className="font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>{s4T("cta")}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* Interactive Walkthrough Deck (4 cols on desktop) */}
          <div className="lg:col-span-4 flex flex-col gap-3.5">
            {interactiveSteps.map((step) => {
              const isCurrent = activeStep === step.num;
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={cn(
                    "flex flex-col gap-2.5 rounded-2xl border p-4 transition-all duration-200 backdrop-blur-xl",
                    isCurrent
                      ? "border-primary/45 bg-card/95 dark:bg-card/90 shadow-lg ring-1 ring-primary/20"
                      : "border-white/20 dark:border-white/10 bg-card/65 hover:bg-card/85",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-primary">
                      {step.badge}
                    </span>
                    {step.isDone ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" />
                        <span>{s3T("verifiedStep")}</span>
                      </span>
                    ) : (
                      <Icon className="size-3.5 text-muted-foreground" />
                    )}
                  </div>

                  <h3 className="font-heading text-sm sm:text-base font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {step.desc}
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleCapabilityTrigger(step.num)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                        isCurrent
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-white/20 dark:border-white/10 bg-background/70 text-foreground hover:border-primary/40",
                      )}
                    >
                      <Play className="size-3 fill-current" />
                      <span>{step.action}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Final Full-Screen Map Launch Card */}
        <div className="mt-8 relative flex flex-col sm:flex-row items-center justify-between gap-6 rounded-3xl border border-primary/25 bg-gradient-to-r from-primary/10 via-card/90 to-secondary/10 p-6 sm:p-10 backdrop-blur-2xl shadow-xl">
          <div className="flex flex-col gap-2 text-center sm:text-start max-w-xl">
            <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
              {s4T("headline")}
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground">
              {s4T("supporting")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto shrink-0">
            <Link
              href="/map"
              className="group inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-primary px-7 text-sm font-extrabold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/95 hover:scale-102 transition-all"
            >
              <span>{s4T("cta")}</span>
              <ArrowRight className="size-4 rtl:rotate-180 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>

            <Link
              href="/"
              className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-white/20 dark:border-white/10 bg-background/70 px-5 text-sm font-bold text-foreground hover:bg-background/90 transition-all"
            >
              <Home className="size-4 text-muted-foreground" />
              <span>{s4T("homeLink")}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

