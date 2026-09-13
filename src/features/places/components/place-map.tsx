"use client";

import dynamic from "next/dynamic";
import { Compass, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Coordinates } from "@/features/places/hooks/use-user-location";
import type { PlaceFlatView } from "@/types/api/place";

const PlaceMapClient = dynamic(() => import("./place-map-client"), {
  ssr: false,
  loading: () => <PlaceMapSkeleton />,
});

function PlaceMapSkeleton() {
  const t = useTranslations("places");

  return (
    <div className="relative flex size-full min-h-[400px] items-center justify-center bg-muted/40 rounded-2xl overflow-hidden border border-border/60">
      <div className="flex flex-col items-center gap-3 text-muted-foreground animate-pulse">
        <Compass className="size-10 text-primary/40 animate-spin" />
        <span className="text-xs font-medium">{t("loadingMap")}</span>
      </div>
    </div>
  );
}

interface PlaceMapProps {
  places: PlaceFlatView[];
  selectedPlace?: PlaceFlatView | null;
  onSelectPlace: (place: PlaceFlatView | null) => void;
  userLocation?: Coordinates | null;
  className?: string;
}

export function PlaceMap(props: PlaceMapProps) {
  return <PlaceMapClient {...props} />;
}
