"use client";

import { useState } from "react";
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

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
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

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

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
    <header className={cn("flex flex-col gap-6", className)}>
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link
          href="/places"
          className="hover:text-primary transition-colors flex items-center gap-1"
        >
          <span>{t("title")}</span>
        </Link>
        <Chevron className="size-3 text-muted-foreground/60" />
        <span
          className="hover:text-primary transition-colors cursor-pointer"
        >
          {place.category.name}
        </span>
        <Chevron className="size-3 text-muted-foreground/60" />
        <span className="font-semibold text-foreground line-clamp-1">
          {place.name}
        </span>
      </nav>

      {/* Hero Visual Cover */}
      <div className="relative aspect-21/9 w-full min-h-[260px] max-h-[460px] overflow-hidden rounded-3xl bg-muted border border-border/60 shadow-lg">
        {place.coverImageUrl ? (
          <Image
            src={place.coverImageUrl}
            alt={place.name || t("unnamedPlace")}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/10 via-primary/5 to-muted">
            <PlaceCategoryIcon
              icon={place.category.icon}
              className="size-20 text-primary/30"
            />
          </div>
        )}

        {/* Gradient dark overlay at bottom for high legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-4 start-4 flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-foreground backdrop-blur-md shadow-xs">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: place.category.color || "#0284C7" }}
            />
            <span>{place.category.name}</span>
          </div>

          {place.isFeatured && (
            <div className="rounded-full bg-amber-500/95 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
              {t("featured")}
            </div>
          )}
        </div>

        {/* Hero Bottom Content Over Banner */}
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-heading text-white tracking-tight drop-shadow-sm">
              {place.name || t("unnamedPlace")}
            </h1>
            {place.isVerified && (
              <BadgeCheck
                className="size-6 sm:size-8 shrink-0 text-sky-400 drop-shadow-xs"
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

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Primary Directions CTA */}
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all hover:scale-102"
          >
            <Navigation className="size-4" />
            <span>{t("directions")}</span>
          </a>

          {/* Quick Call button if phone exists */}
          {place.phone && (
            <a
              href={`tel:${place.phone}`}
              className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm font-semibold text-foreground shadow-2xs hover:bg-accent transition-colors"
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
              className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm font-semibold text-foreground shadow-2xs hover:bg-accent transition-colors"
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
          className="inline-flex items-center gap-1.5 rounded-2xl border border-border/80 bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer shadow-2xs"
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
