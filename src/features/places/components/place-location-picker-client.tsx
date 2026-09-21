"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PlaceLocationPickerClientProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  className?: string;
}

const DAMIETTA_CENTER: [number, number] = [31.4165, 31.8133];

export default function PlaceLocationPickerClient({
  latitude,
  longitude,
  onChange,
  className,
}: PlaceLocationPickerClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = latitude || DAMIETTA_CENTER[0];
    const initialLng = longitude || DAMIETTA_CENTER[1];

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
        subdomains: "abcd",
      },
    ).addTo(map);

    const pinHtml = `
      <div class="relative flex flex-col items-center origin-bottom select-none cursor-grab active:cursor-grabbing">
        <!-- Marker Pin Head (matching map place markers) -->
        <div class="relative flex items-center justify-center size-9 rounded-full shadow-none border border-white/70 dark:border-zinc-800 transition-transform text-white" style="background-color: #0075ff;">
          <span class="absolute -inset-2 rounded-full animate-ping opacity-50 pointer-events-none" style="background-color: #0075ff;"></span>
          <div class="size-4 flex items-center justify-center">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
        </div>

        <!-- Marker Pin Point -->
        <div class="size-2.5 -mt-1.5 rotate-45 border-r border-b border-white/70 dark:border-zinc-800 shadow-none" style="background-color: #0075ff;"></div>
      </div>
    `;

    const icon = L.divIcon({
      html: pinHtml,
      className: "bg-transparent border-none",
      iconSize: [36, 42],
      iconAnchor: [18, 42],
    });

    const marker = L.marker([initialLat, initialLng], {
      icon,
      draggable: true,
    }).addTo(map);

    marker.on("drag", () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on("click", (e) => {
      marker.setLatLng(e.latlng);
      onChangeRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []); // Run once on mount

  // Update marker position when lat/lng props change from inputs
  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      const currentPos = markerRef.current.getLatLng();
      if (
        Math.abs(currentPos.lat - latitude) > 0.0001 ||
        Math.abs(currentPos.lng - longitude) > 0.0001
      ) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapRef.current.panTo([latitude, longitude]);
      }
    }
  }, [latitude, longitude]);

  return <div ref={containerRef} className={`size-full z-0 ${className || ""}`} />;
}
