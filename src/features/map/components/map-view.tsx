"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useLocale, useTranslations } from "next-intl";

import {
  DAMIETTA_CENTER,
  DEFAULT_MAP_ZOOM,
  MAP_STYLES,
  MAPBOX_TOKEN,
  type MapStyleKey,
} from "@/config/map";
import { useTheme } from "@/providers/theme-provider";
import { useUserLocation } from "@/features/places/hooks/use-user-location";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { PlaceFlatView } from "@/types/api/place";
import type { RouteCoordinates, RouteSummary, TransportMode } from "../types";
import { fetchMapboxRoute } from "../services/mapbox-directions";
import { useTransportRouteDetail, useHubRoutes } from "../hooks/use-transport-routes";
import { createPlaceMarkerElement } from "./place-marker-element";
import { MapControls } from "./map-controls";
import { MapSearch } from "./map-search";
import { MapFilters } from "./map-filters";
import { SelectedPlacePanel } from "./selected-place-panel";
import { AvailableRoutesCard } from "./available-routes-card";
import { RouteInspectorPanel } from "./route-inspector-panel";
import { TransportPanel } from "./transport-panel";
import { MapAuthorActions } from "./map-author-actions";

interface MapViewProps {
  places: PlaceFlatView[];
  categories: PlaceCategoryView[];
  selectedCategoryId?: string;
  onSelectCategory: (id?: string) => void;
  totalCount?: number;
  className?: string;
}

// Safeguard against Mapbox GL v3 bug where _updateProjection is called when this.style is undefined
if (typeof window !== "undefined" && mapboxgl?.Map?.prototype) {
  const mapProto = mapboxgl.Map.prototype as unknown as {
    _updateProjection?: (projection: unknown) => unknown;
    _safeProjectionPatched?: boolean;
    style?: unknown;
  };

  if (!mapProto._safeProjectionPatched && typeof mapProto._updateProjection === "function") {
    const origUpdateProjection = mapProto._updateProjection;
    mapProto._updateProjection = function (this: { style?: unknown }, projection: unknown) {
      if (!this.style) {
        return this;
      }
      return origUpdateProjection.call(this, projection);
    };
    mapProto._safeProjectionPatched = true;
  }
}

const ROUTE_SOURCE_ID = "rawaya-route-source";
const ROUTE_LAYER_LINE = "rawaya-route-line";
const ROUTE_LAYER_GLOW = "rawaya-route-glow";

function setupRouteLayers(map: mapboxgl.Map) {
  if (!map.getSource(ROUTE_SOURCE_ID)) {
    map.addSource(ROUTE_SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
  }

  if (!map.getLayer(ROUTE_LAYER_GLOW)) {
    map.addLayer({
      id: ROUTE_LAYER_GLOW,
      type: "line",
      source: ROUTE_SOURCE_ID,
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#0075ff",
        "line-width": 8,
        "line-opacity": 0.35,
        "line-blur": 3,
      },
    });
  }

  if (!map.getLayer(ROUTE_LAYER_LINE)) {
    map.addLayer({
      id: ROUTE_LAYER_LINE,
      type: "line",
      source: ROUTE_SOURCE_ID,
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#0075ff",
        "line-width": 4,
        "line-opacity": 0.95,
      },
    });
  }
}

function renderRouteOnMap(map: mapboxgl.Map, geometry: GeoJSON.LineString, color = "#0075ff") {
  const source = map.getSource(ROUTE_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
  if (!source) return;

  source.setData({
    type: "Feature",
    properties: {},
    geometry,
  });

  if (map.getLayer(ROUTE_LAYER_LINE)) {
    map.setPaintProperty(ROUTE_LAYER_LINE, "line-color", color);
  }
  if (map.getLayer(ROUTE_LAYER_GLOW)) {
    map.setPaintProperty(ROUTE_LAYER_GLOW, "line-color", color);
  }

  const coordinates = geometry.coordinates;
  if (coordinates.length > 0) {
    const bounds = new mapboxgl.LngLatBounds(
      coordinates[0] as [number, number],
      coordinates[0] as [number, number],
    );

    for (const coord of coordinates) {
      bounds.extend(coord as [number, number]);
    }

    map.fitBounds(bounds, {
      padding: { top: 120, bottom: 120, left: 100, right: 100 },
      maxZoom: 16,
      duration: 1200,
    });
  }
}

function clearRouteFromMap(map: mapboxgl.Map) {
  const source = map.getSource(ROUTE_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
  if (!source) return;
  source.setData({
    type: "FeatureCollection",
    features: [],
  });
}

function createStopMarkerElement(
  stopNumber: number,
  name: string,
  isOriginOrDest: boolean,
  color = "#0075ff",
  onClick?: () => void,
) {
  const el = document.createElement("div");
  el.className =
    "group relative flex items-center justify-center cursor-pointer rawaya-stop-marker";

  const badgeBg = isOriginOrDest
    ? "bg-amber-500 ring-2 ring-amber-400/60 text-slate-950 font-black"
    : "text-white font-bold ring-2 ring-white/40";
  const customBg = isOriginOrDest ? "" : `background-color: ${color};`;

  el.innerHTML = `
    <div class="flex size-6 items-center justify-center rounded-full text-[11px] border-2 border-white shadow-none transition-transform duration-200 group-hover:scale-125 ${badgeBg}" style="${customBg}">
      ${stopNumber}
    </div>
    <div class="pointer-events-none absolute bottom-full mb-2 hidden whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/95 px-2.5 py-1 text-xs font-bold text-foreground backdrop-blur-xl shadow-none group-hover:block z-50">
      ${name}
    </div>
  `;

  if (onClick) {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
  }

  return el;
}

export default function MapView({
  places,
  categories,
  selectedCategoryId,
  onSelectCategory,
  totalCount,
  className,
}: MapViewProps) {
  const t = useTranslations("map");
  const uiLocale = useLocale();
  const { resolvedTheme } = useTheme();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const markersMapRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const stopMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);

  // Map ready state
  const [isMapReady, setIsMapReady] = useState(false);

  // Selected place state & connected transit routes
  const [selectedPlace, setSelectedPlace] = useState<PlaceFlatView | null>(null);
  const [isRoutesCardOpen, setIsRoutesCardOpen] = useState(true);

  const { data: selectedPlaceHubRoutes } = useHubRoutes(
    selectedPlace ? selectedPlace.slug || selectedPlace.id : undefined,
    uiLocale,
  );
  const connectedRoutes = [
    ...(selectedPlaceHubRoutes?.departures || []),
    ...(selectedPlaceHubRoutes?.transits || []),
    ...(selectedPlaceHubRoutes?.arrivals || []),
  ];
  const uniqueConnectedRoutes = Array.from(
    new Map(connectedRoutes.map((r) => [r.id, r])).values(),
  );

  useEffect(() => {
    if (selectedPlace) {
      setIsRoutesCardOpen(true);
    }
  }, [selectedPlace?.id]);

  // Selected transit route state
  const [selectedTransitRouteSlug, setSelectedTransitRouteSlug] = useState<string | null>(null);
  const { data: selectedTransitRoute } = useTransportRouteDetail(
    selectedTransitRouteSlug,
    uiLocale,
  );

  // Map viewport & style state
  const [is3D, setIs3D] = useState(false);
  const [customStyle, setCustomStyle] = useState<MapStyleKey | null>(null);
  const currentStyle: MapStyleKey = customStyle ?? (resolvedTheme === "dark" ? "dark" : "light");
  const activeStyleRef = useRef<MapStyleKey>(currentStyle);

  // Directions & Routing state
  const [isNavigating, setIsNavigating] = useState(false);
  const [transportMode, setTransportMode] = useState<TransportMode>("driving");
  const [routeData, setRouteData] = useState<RouteSummary | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Geolocation
  const {
    location: userLocation,
    loading: isLocating,
    requestLocation,
    clearLocation,
  } = useUserLocation();

  // Initialize Mapbox Instance
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[currentStyle],
      center: DAMIETTA_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      attributionControl: false,
    });

    mapInstanceRef.current = map;
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-left");

    map.on("load", () => {
      setIsMapReady(true);
      setupRouteLayers(map);
    });

    map.on("error", (e) => {
      if (
        e.error?.message?.includes("applyProjectionUpdate") ||
        e.error?.message?.includes("abort") ||
        e.error?.message?.includes("canceled")
      ) {
        return;
      }
    });

    map.on("click", (e) => {
      const originalTarget = e.originalEvent.target as HTMLElement | null;
      if (
        originalTarget &&
        (originalTarget.closest(".rawaya-map-marker") ||
          originalTarget.closest(".rawaya-stop-marker"))
      ) {
        return;
      }
      setSelectedPlace(null);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.resize();
      }
    });
    resizeObserver.observe(mapContainerRef.current);

    const markersMap = markersMapRef.current;
    return () => {
      resizeObserver.disconnect();
      markersMap.forEach((marker) => marker.remove());
      markersMap.clear();
      stopMarkersRef.current.forEach((m) => m.remove());
      stopMarkersRef.current = [];
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      try {
        map.remove();
      } catch {
        // Safe unmount
      }
      mapInstanceRef.current = null;
      setIsMapReady(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize Style changes ONLY when style key changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (activeStyleRef.current === currentStyle) return;
    activeStyleRef.current = currentStyle;

    map.setStyle(MAP_STYLES[currentStyle]);
    map.once("style.load", () => {
      setupRouteLayers(map);
      if (selectedTransitRoute) {
        renderRouteOnMap(
          map,
          selectedTransitRoute.geometry,
          selectedTransitRoute.color || "#0075ff",
        );
      } else if (routeData) {
        renderRouteOnMap(map, routeData.geometry);
      }
    });
  }, [currentStyle, isMapReady, selectedTransitRoute, routeData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize Point-to-Point Navigation Route changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (routeData) {
      setupRouteLayers(map);
      renderRouteOnMap(map, routeData.geometry, "#0075ff");
    } else if (!selectedTransitRoute) {
      clearRouteFromMap(map);
    }
  }, [routeData, isMapReady, selectedTransitRoute]);

  // Synchronize Transit Route Line & Stop Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    // Clear previous stop markers
    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];

    if (selectedTransitRoute) {
      setupRouteLayers(map);
      renderRouteOnMap(
        map,
        selectedTransitRoute.geometry,
        selectedTransitRoute.color || "#0075ff",
      );

      // Render numbered stop markers
      selectedTransitRoute.stops.forEach((stop) => {
        if (!stop.place) return;
        const isOriginOrDest =
          stop.stopType === "ORIGIN" || stop.stopType === "DESTINATION";
        const el = createStopMarkerElement(
          stop.sequence,
          stop.place.name,
          isOriginOrDest,
          selectedTransitRoute.color || "#0075ff",
          () => {
            map.flyTo({
              center: [stop.place.longitude, stop.place.latitude],
              zoom: 15.5,
              duration: 800,
            });
          },
        );

        const marker = new mapboxgl.Marker({
          element: el,
          anchor: "center",
        })
          .setLngLat([stop.place.longitude, stop.place.latitude])
          .addTo(map);

        stopMarkersRef.current.push(marker);
      });
    } else if (!routeData) {
      clearRouteFromMap(map);
    }
  }, [selectedTransitRoute, isMapReady, routeData]);

  // Update Place Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    const currentMarkerIds = new Set<string>();

    places.forEach((place) => {
      currentMarkerIds.add(place.id);
      const isSelected = selectedPlace?.id === place.id;
      const existing = markersMapRef.current.get(place.id);

      if (existing) {
        existing.remove();
        markersMapRef.current.delete(place.id);
      }

      const el = createPlaceMarkerElement(place, isSelected, (p) => {
        setSelectedPlace(p);
        map.flyTo({
          center: [p.longitude, p.latitude],
          zoom: Math.max(map.getZoom(), 14.5),
          duration: 800,
        });
      });

      const marker = new mapboxgl.Marker({
        element: el,
        anchor: "bottom",
      })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);

      markersMapRef.current.set(place.id, marker);
    });

    markersMapRef.current.forEach((marker, id) => {
      if (!currentMarkerIds.has(id)) {
        marker.remove();
        markersMapRef.current.delete(id);
      }
    });
  }, [isMapReady, places, selectedPlace]);

  // Update User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const el = document.createElement("div");
      el.className = "relative flex size-6 items-center justify-center";
      el.innerHTML = `
        <span class="absolute size-6 rounded-full bg-blue-500/30 animate-ping"></span>
        <span class="relative size-4 rounded-full border border-white bg-blue-600 shadow-none"></span>
      `;

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([userLocation.longitude, userLocation.latitude])
        .addTo(map);

      userMarkerRef.current = marker;

      map.flyTo({
        center: [userLocation.longitude, userLocation.latitude],
        zoom: 14.5,
        duration: 1000,
      });
    }
  }, [userLocation]);

  // Request route calculation
  const calculateRoute = useCallback(
    async (
      dest: PlaceFlatView,
      mode: TransportMode = transportMode,
    ) => {
      setIsRouteLoading(true);
      setRouteError(null);

      try {
        const origin: RouteCoordinates = userLocation
          ? { latitude: userLocation.latitude, longitude: userLocation.longitude }
          : { latitude: DAMIETTA_CENTER[1], longitude: DAMIETTA_CENTER[0] };

        const destination: RouteCoordinates = {
          latitude: dest.latitude,
          longitude: dest.longitude,
        };

        const result = await fetchMapboxRoute(origin, destination, mode);

        if (result) {
          setRouteData(result);
          if (mapInstanceRef.current) {
            renderRouteOnMap(mapInstanceRef.current, result.geometry);
          }
        } else {
          setRouteError(t("routeError"));
        }
      } catch {
        setRouteError(t("routeError"));
      } finally {
        setIsRouteLoading(false);
      }
    },
    [userLocation, transportMode, t],
  );

  const handleStartDirections = (place: PlaceFlatView) => {
    setIsNavigating(true);
    calculateRoute(place, transportMode);
  };

  const handleSelectTransportMode = (mode: TransportMode) => {
    setTransportMode(mode);
    if (selectedPlace) {
      calculateRoute(selectedPlace, mode);
    }
  };

  const handleExitRoute = () => {
    if (mapInstanceRef.current) {
      clearRouteFromMap(mapInstanceRef.current);
    }
    setRouteData(null);
    setIsNavigating(false);
    setRouteError(null);
  };

  const handleSelectTransitRoute = (slug: string) => {
    setIsNavigating(false);
    setRouteData(null);
    setSelectedPlace(null);
    setSelectedTransitRouteSlug(slug);
  };

  const handleClearTransitRoute = () => {
    setSelectedTransitRouteSlug(null);
    if (mapInstanceRef.current) {
      clearRouteFromMap(mapInstanceRef.current);
    }
    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];
  };

  // Map Controls Callbacks
  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn({ duration: 300 });
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut({ duration: 300 });
  };

  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo({
      center: DAMIETTA_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      pitch: 0,
      bearing: 0,
      duration: 1000,
    });
    setIs3D(false);
  };

  const handleToggle3D = () => {
    if (!mapInstanceRef.current) return;
    const next3D = !is3D;
    setIs3D(next3D);
    mapInstanceRef.current.easeTo({
      pitch: next3D ? 55 : 0,
      bearing: next3D ? -20 : 0,
      duration: 800,
    });
  };

  const handleFlyToPreset = (
    coords: [number, number],
    zoom: number,
    pitch = 0,
  ) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo({
      center: coords,
      zoom,
      pitch,
      duration: 1200,
    });
  };

  const handleSelectStyle = (styleKey: MapStyleKey) => {
    setCustomStyle(styleKey);
  };

  const handleSelectPlaceFromSearch = (place: PlaceFlatView) => {
    setSelectedPlace(place);
    mapInstanceRef.current?.flyTo({
      center: [place.longitude, place.latitude],
      zoom: 15.5,
      duration: 1000,
    });
  };

  return (
    <div
      className={`relative size-full overflow-hidden bg-muted/20 select-none ${className || ""}`}
    >
      {/* Mapbox Canvas Container */}
      <div ref={mapContainerRef} className="size-full z-0" />

      {/* Floating Top Header Area: Search + Category Filters */}
      <div className="absolute top-4 start-4 end-4 sm:end-auto sm:start-6 z-20 flex flex-col gap-2.5 max-w-2xl pointer-events-none">
        <MapSearch
          places={places}
          onSelectPlace={handleSelectPlaceFromSearch}
          onSelectRoute={handleSelectTransitRoute}
          isLocating={isLocating}
          hasLocation={Boolean(userLocation)}
          onRequestLocation={requestLocation}
          onClearLocation={clearLocation}
        />

        <MapFilters
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={onSelectCategory}
          totalCount={totalCount}
        />
      </div>

      {/* Floating Map Controls Cluster (Top End) */}
      <div className="absolute top-4 end-4 sm:end-6 z-20 pointer-events-auto">
        <MapControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onRecenter={handleRecenter}
          onToggle3D={handleToggle3D}
          is3D={is3D}
          onFlyToPreset={handleFlyToPreset}
          currentStyle={currentStyle}
          onSelectStyle={handleSelectStyle}
        />
      </div>

      {/* Floating Route Inspector Panel */}
      {selectedTransitRoute && (
        <div className="absolute start-4 sm:start-6 bottom-4 sm:bottom-auto sm:top-36 z-30 max-w-[calc(100vw-2rem)] sm:max-w-md">
          <RouteInspectorPanel
            route={selectedTransitRoute}
            onClose={handleClearTransitRoute}
            onSelectStop={(stop) => {
              if (stop.place) {
                mapInstanceRef.current?.flyTo({
                  center: [stop.place.longitude, stop.place.latitude],
                  zoom: 15.5,
                  duration: 800,
                });
              }
            }}
          />
        </div>
      )}

      {/* Floating Selected Place Drawer & Separated Available Routes Card */}
      {!selectedTransitRoute && selectedPlace && (
        <div className="absolute start-4 sm:start-6 bottom-4 sm:bottom-auto sm:top-36 z-30 flex flex-col md:flex-row items-start gap-3.5 max-w-[calc(100vw-2rem)] max-h-[85vh] sm:max-h-none overflow-y-auto sm:overflow-visible pointer-events-none">
          {isNavigating ? (
            <TransportPanel
              destination={selectedPlace}
              route={routeData}
              currentMode={transportMode}
              onSelectMode={handleSelectTransportMode}
              isLoading={isRouteLoading}
              error={routeError}
              onClose={handleExitRoute}
            />
          ) : (
            <>
              <SelectedPlacePanel
                place={selectedPlace}
                onClose={() => setSelectedPlace(null)}
                onRequestDirections={handleStartDirections}
                hasRoutes={uniqueConnectedRoutes.length > 0}
                routesCount={uniqueConnectedRoutes.length}
                isRoutesCardOpen={isRoutesCardOpen}
                onToggleRoutes={() => setIsRoutesCardOpen((prev) => !prev)}
              />

              {uniqueConnectedRoutes.length > 0 && isRoutesCardOpen && (
                <AvailableRoutesCard
                  routes={uniqueConnectedRoutes}
                  hubName={selectedPlace.name}
                  onSelectRoute={(r) => handleSelectTransitRoute(r.slug)}
                  onClose={() => setIsRoutesCardOpen(false)}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* Author & Editorial Floating Action (Bottom Start) */}
      <div className="absolute bottom-4 start-4 sm:start-6 z-20 hidden sm:block">
        <MapAuthorActions />
      </div>

      {/* Places Count Badge (Bottom End) */}
      <div className="absolute bottom-4 end-4 sm:end-6 z-10 rounded-full border border-white/20 dark:border-white/10 bg-background/70 px-3 py-1 text-[11px] font-bold text-foreground backdrop-blur-xl shadow-none pointer-events-none">
        {t("placesCount", { count: places.length })}
      </div>
    </div>
  );
}
