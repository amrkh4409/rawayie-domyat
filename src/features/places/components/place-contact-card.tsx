"use client";

import { ExternalLink, Globe, MapPin, Navigation, Phone } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { PlaceFlatView } from "@/types/api/place";

interface PlaceContactCardProps {
  place: PlaceFlatView;
  className?: string;
}

export function PlaceContactCard({ place, className }: PlaceContactCardProps) {
  const t = useTranslations("places");

  const directionsUrl =
    place.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

  const hasAnyContact = Boolean(
    place.phone ||
      place.website ||
      place.address ||
      place.facebook ||
      place.instagram,
  );

  if (!hasAnyContact) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs transition-all",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-border/50 pb-4 text-base font-bold font-heading text-foreground">
        <MapPin className="size-4.5 text-primary" aria-hidden />
        <span>{t("contactInfo")}</span>
      </div>

      <div className="flex flex-col gap-3.5 text-xs">
        {/* Address */}
        {place.address && (
          <div className="flex items-start gap-2.5 text-muted-foreground leading-relaxed">
            <MapPin className="size-4 shrink-0 text-primary/80 mt-0.5" />
            <span className="text-foreground font-medium">{place.address}</span>
          </div>
        )}

        {/* Phone */}
        {place.phone && (
          <div className="flex items-center justify-between gap-2 py-1 border-t border-border/40 pt-2.5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="size-4 text-primary/80" />
              <span>{t("phone")}:</span>
            </div>
            <a
              href={`tel:${place.phone}`}
              className="font-bold text-primary hover:underline"
              dir="ltr"
            >
              {place.phone}
            </a>
          </div>
        )}

        {/* Website */}
        {place.website && (
          <div className="flex items-center justify-between gap-2 py-1 border-t border-border/40 pt-2.5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Globe className="size-4 text-primary/80" />
              <span>{t("website")}:</span>
            </div>
            <a
              href={place.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline max-w-[200px] truncate"
              dir="ltr"
            >
              <span className="truncate">{place.website.replace(/^https?:\/\//, "")}</span>
              <ExternalLink className="size-3 shrink-0" />
            </a>
          </div>
        )}

        {/* Social Accounts */}
        {(place.facebook || place.instagram) && (
          <div className="flex items-center gap-2.5 pt-3 border-t border-border/40">
            {place.facebook && (
              <a
                href={place.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent hover:border-primary/40 transition-colors shadow-2xs"
              >
                <span>Facebook</span>
                <ExternalLink className="size-3 text-muted-foreground" />
              </a>
            )}
            {place.instagram && (
              <a
                href={place.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent hover:border-primary/40 transition-colors shadow-2xs"
              >
                <span>Instagram</span>
                <ExternalLink className="size-3 text-muted-foreground" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Direct Directions Primary Button */}
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all hover:scale-101"
      >
        <Navigation className="size-4" />
        <span>{t("directions")}</span>
      </a>
    </div>
  );
}
