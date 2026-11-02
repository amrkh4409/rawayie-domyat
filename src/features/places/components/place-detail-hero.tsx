"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  MapPin,
  Navigation,
  Phone,
  Share2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/components/shared/gsap-animations";
import type { PlaceDetailView } from "@/types/api/place";
import { PlaceCategoryIcon } from "./place-category-icon";

interface PlaceDetailHeroProps {
  place: PlaceDetailView;
  className?: string;
}

export function PlaceDetailHero({ place, className }: PlaceDetailHeroProps) {
  const t = useTranslations("places");
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const [hasImageError, setHasImageError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  // GSAP Entrance Choreography
  useGSAP(
    () => {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-breadcrumb]", { opacity: 0, y: 8, duration: 0.35 })
        .from("[data-hero-banner]", { opacity: 0, scale: 0.99, duration: 0.6 }, "-=0.15")
        .from("[data-hero-content]", { opacity: 0, y: 16, duration: 0.45 }, "-=0.25")
        .from("[data-hero-actions]", { opacity: 0, y: 12, duration: 0.4 }, "-=0.2");
    },
    { scope: containerRef, dependencies: [reducedMotion] },
  );

  const handleShare = async () => {
    if (typeof window === "undefined") return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: place.name || "",
          text: place.shortDescription || "",
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignored
    }
  };

  const Chevron = locale === "ar" ? ChevronLeft : ChevronRight;

  return (
    <header ref={containerRef} className={cn("flex flex-col gap-6", className)}>
      {/* Breadcrumbs */}
      <nav
        data-hero-breadcrumb
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link
          href="/map"
          className="hover:text-primary transition-colors flex items-center gap-1"
        >
          <span>{t("title")}</span>
        </Link>
        <Chevron className="size-3 text-muted-foreground/60" />
        <Link
          href={`/map?category=${place.category.slug}`}
          className="hover:text-primary transition-colors"
        >
          {place.category.name}
        </Link>
        <Chevron className="size-3 text-muted-foreground/60" />
        <span className="font-semibold text-foreground line-clamp-1">
          {place.name}
        </span>
      </nav>

      {/* Hero Visual Banner */}
      <div
        data-hero-banner
        className="relative aspect-21/9 w-full min-h-[280px] max-h-[480px] overflow-hidden rounded-3xl bg-muted border border-border/70 shadow-xl"
      >
        {place.coverImageUrl && !hasImageError ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-primary/5 to-muted">
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-24 text-primary/30"
            />
          </div>
        )}

        {/* Ambient Dark Vignette for Pristine Legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

        {/* Category & Status Floating Badges */}
        <div className="absolute top-4 start-4 flex items-center gap-2 z-10">
          <div className="flex items-center gap-1.5 rounded-full border border-border/40 bg-background/90 px-3.5 py-1 text-xs font-bold text-foreground backdrop-blur-md shadow-md">
            <span
              className="size-2 rounded-full shadow-2xs"
              style={{ backgroundColor: place.category.color || "#0075ff" }}
            />
            <span>{place.category.name}</span>
          </div>

          {place.isFeatured && (
            <div className="rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-white shadow-md">
              {t("featured")}
            </div>
          )}
        </div>

        {/* Hero Bottom Content Banner */}
        <div
          data-hero-content
          className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col gap-2.5 z-10"
        >
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-heading text-white tracking-tight drop-shadow-sm">
              {place.name || t("unnamedPlace")}
            </h1>
            {place.isVerified && (
              <BadgeCheck
                className="size-6 sm:size-8 shrink-0 text-sky-400 drop-shadow-md"
                aria-label={t("verified")}
              />
            )}
          </div>

          {place.shortDescription && (
            <p className="text-sm sm:text-base text-white/90 max-w-3xl line-clamp-2 leading-relaxed drop-shadow-xs">
              {place.shortDescription}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/80 pt-1">
            {place.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0 text-sky-400" />
                <span>{place.address}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Eye className="size-3.5 shrink-0 text-white/70" />
              <span>{t("views", { count: place.viewCount })}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Action Toolbar with GSAP Animation */}
      <div
        data-hero-actions
        className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Primary Directions CTA */}
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all hover:scale-102"
          >
            <Navigation className="size-4" />
            <span>{t("directions")}</span>
          </a>

          {/* Quick Call button if phone exists */}
          {place.phone && (
            <a
              href={`tel:${place.phone}`}
              className="inline-flex items-center gap-2 rounded-2xl border border-border/80 bg-card px-4 py-3 text-xs sm:text-sm font-semibold text-foreground shadow-2xs hover:bg-accent hover:border-primary/40 transition-colors"
            >
              <Phone className="size-4 text-primary" />
              <span>{t("callNow")}</span>
            </a>
          )}

          {/* Website link */}
          {place.website && (
            <a
              href={place.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl border border-border/80 bg-card px-4 py-3 text-xs sm:text-sm font-semibold text-foreground shadow-2xs hover:bg-accent hover:border-primary/40 transition-colors"
            >
              <Globe className="size-4 text-primary" />
              <span>{t("visitWebsite")}</span>
            </a>
          )}
        </div>

        {/* Share Button */}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-border/80 bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-accent hover:border-primary/40 transition-colors cursor-pointer shadow-2xs"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-500" />
              <span className="text-emerald-500 font-bold">{t("linkCopied")}</span>
            </>
          ) : (
            <>
              <Share2 className="size-3.5 text-muted-foreground" />
              <span>{t("share")}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
