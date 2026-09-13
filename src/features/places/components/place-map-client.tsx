"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Locate, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Coordinates } from "@/features/places/hooks/use-user-location";
import type { PlaceFlatView } from "@/types/api/place";

interface PlaceMapClientProps {
  places: PlaceFlatView[];
  selectedPlace?: PlaceFlatView | null;
  onSelectPlace: (place: PlaceFlatView | null) => void;
  userLocation?: Coordinates | null;
  className?: string;
}

const DAMIETTA_CENTER: [number, number] = [31.4165, 31.8133];
const DEFAULT_ZOOM = 12;

export default function PlaceMapClient({
  places,
  selectedPlace,
  onSelectPlace,
  userLocation,
  className,
}: PlaceMapClientProps) {
  const t = useTranslations("places");
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DAMIETTA_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // CartoDB Voyager tiles (crisp, modern, high contrast)
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
        subdomains: "abcd",
      },
    ).addTo(map);

    // Click outside to deselect
    map.on("click", (e) => {
      // If clicking directly on map background
      const target = e.originalEvent?.target as HTMLElement | undefined;
      if (target && !target.closest(".custom-place-marker")) {
        onSelectPlace(null);
      }
    });

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    // Handle container resize
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [onSelectPlace]);

  // Update Place Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    places.forEach((place) => {
      const isSelected = selectedPlace?.id === place.id;
      const categoryColor = place.category.color || "#0284C7";

      const markerHtml = `
        <div class="custom-place-marker relative flex items-center justify-center cursor-pointer transition-transform duration-200 ${
          isSelected ? "scale-125 z-50" : "hover:scale-110"
        }">
          <div class="relative flex items-center justify-center size-9 rounded-full shadow-lg border-2 border-white dark:border-zinc-900 transition-shadow" style="background-color: ${categoryColor};">
            ${
              isSelected
                ? '<span class="absolute -inset-1 rounded-full animate-ping opacity-75" style="background-color: ' +
                  categoryColor +
                  ';"></span>'
                : ""
            }
            <span class="size-3.5 rounded-full bg-white shadow-xs"></span>
          </div>
          <div class="absolute -bottom-1.5 size-3 rotate-45 border-r-2 border-b-2 border-white dark:border-zinc-900" style="background-color: ${categoryColor};"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: "bg-transparent border-none",
        iconSize: [36, 42],
        iconAnchor: [18, 42],
        popupAnchor: [0, -42],
      });

      const marker = L.marker([place.latitude, place.longitude], {
        icon: customIcon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectPlace(place);
        map.flyTo([place.latitude, place.longitude], Math.max(map.getZoom(), 14), {
          duration: 0.6,
        });
      });

      markersGroup.addLayer(marker);
    });
  }, [places, selectedPlace, onSelectPlace]);

  // Smooth fly to selected place if changed externally
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedPlace) return;

    map.flyTo(
      [selectedPlace.latitude, selectedPlace.longitude],
      Math.max(map.getZoom(), 14),
      { duration: 0.6 },
    );
  }, [selectedPlace]);

  // Update User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const userHtml = `
        <div class="relative flex items-center justify-center size-6">
          <span class="absolute size-6 rounded-full bg-blue-500/30 animate-ping"></span>
          <span class="relative size-4 rounded-full border-2 border-white bg-blue-600 shadow-md"></span>
        </div>
      `;

      const userIcon = L.divIcon({
        html: userHtml,
        className: "bg-transparent border-none",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([userLocation.latitude, userLocation.longitude], {
        icon: userIcon,
        zIndexOffset: 500,
      }).addTo(map);

      userMarkerRef.current = marker;

      // Pan to user location initially
      map.flyTo([userLocation.latitude, userLocation.longitude], 14, {
        duration: 0.8,
      });
    }
  }, [userLocation]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (places.length > 0) {
      const bounds = L.latLngBounds(places.map((p) => [p.latitude, p.longitude]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    } else {
      map.flyTo(DAMIETTA_CENTER, DEFAULT_ZOOM, { duration: 0.8 });
    }
  };

  return (
    <div className={`relative size-full overflow-hidden ${className || ""}`}>
      <div ref={mapContainerRef} className="size-full z-0" />

      {/* Recenter / Reset Button */}
      <button
        type="button"
        onClick={handleRecenter}
        title={t("recenterMap")}
        aria-label={t("recenterMap")}
        className="absolute top-4 end-4 z-10 flex size-9 items-center justify-center rounded-xl border border-border/80 bg-background/90 text-foreground shadow-md backdrop-blur-xs transition-colors hover:bg-background cursor-pointer"
      >
        <RotateCcw className="size-4" />
      </button>
    </div>
  );
}
