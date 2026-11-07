"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowRight, Check, MapPin } from "lucide-react";

import { Link, useRouter } from "@/i18n/navigation";
import { getAdminPlace } from "@/lib/api/places";
import {
  DAMIETTA_CENTER,
  DEFAULT_MAP_ZOOM,
  MAP_STYLES,
  MAPBOX_TOKEN,
  type MapStyleKey,
} from "@/config/map";
import { useTheme } from "@/providers/theme-provider";
import {
  useUserLocation,
  type Coordinates,
  type LocationErrorCode,
} from "@/features/places/hooks/use-user-location";
import { LocationPermissionDialog } from "./location-permission-dialog";
import {
  StopDirectionsDialog,
  type StopDirectionsTrigger,
} from "./stop-directions-dialog";
import {
  useCreatePlace,
  useUpdatePlace,
  useDeletePlace,
} from "@/features/places/hooks/use-places";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type {
  CreatePlaceBody,
  PlaceFlatView,
} from "@/types/api/place";
import type {
  CreateTransportRouteBody,
  TransportRouteDetailView,
  TransportRouteFlatView,
} from "@/types/api/transport";
import type { RouteCoordinates, RouteSummary, TransportMode } from "../types";
import { fetchMapboxRoute, fetchMultiStopMapboxRoute } from "../services/mapbox-directions";
import {
  calculateDistanceMeters,
  findClosestPointOnPolyline,
  calculateRemainingEtaMinutes,
  isOffRoute,
  hasArrivedAtDestination,
} from "../utils/route-tracker";
import {
  useTransportRoutes,
  useTransportRouteDetail,
  useHubRoutes,
  useCreateTransportRoute,
  useUpdateTransportRoute,
  useDeleteTransportRoute,
  useUpdateRouteStops,
} from "../hooks/use-transport-routes";
import {
  createPlaceMarkerElement,
  updatePlaceMarkerElement,
  getCategorySvg,
} from "./place-marker-element";
import {
  evaluateMarkerVisibility,
  getZoomTier,
  type ZoomTier,
} from "../utils/marker-visibility-engine";
import { isStationOrStandardPlace } from "../utils/transport-filter";
import { MapControls } from "./map-controls";
import { MapSearch } from "./map-search";
import { MapFilters } from "./map-filters";
import { MapAddMenu } from "./map-add-menu";
import { MapModeIndicator } from "./map-mode-indicator";
import { MapPlaceEditorPanel } from "./map-place-editor-panel";
import {
  MapTransportDrawerPanel,
  type DrawnStop,
} from "./map-transport-drawer-panel";
import { cn } from "@/lib/utils";
import { SelectedPlacePanel } from "./selected-place-panel";
import { AvailableRoutesCard } from "./available-routes-card";
import { RouteInspectorPanel } from "./route-inspector-panel";
import { TransportPanel } from "./transport-panel";
import { ConfirmDialog } from "./unsaved-changes-dialog";

type MapMode =
  | "NORMAL"
  | "PLACE_SELECTING"
  | "PLACE_EDITING"
  | "TRANSPORT_DRAWING"
  | "TRANSPORT_EDITING";

export type MapShowcaseCommand =
  | { type: "flyToPreset"; presetKey: string; coords: [number, number]; zoom: number; pitch?: number }
  | { type: "selectPlace"; placeId: string }
  | { type: "selectCategory"; categoryId?: string }
  | { type: "toggle3D"; is3D: boolean }
  | { type: "setStyle"; style: MapStyleKey }
  | { type: "resetView" };

export interface MapViewProps {
  places: PlaceFlatView[];
  categories: PlaceCategoryView[];
  selectedCategoryId?: string;
  onSelectCategory: (id?: string) => void;
  totalCount?: number;
  className?: string;
  showcaseMode?: boolean;
  externalCommand?: MapShowcaseCommand | null;
  onUserInteraction?: (type: "pan" | "zoom" | "marker" | "filter" | "search" | "style") => void;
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

function renderRouteOnMap(
  map: mapboxgl.Map,
  geometry: GeoJSON.LineString,
  color = "#0075ff",
  fitBounds = true,
) {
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
  if (fitBounds && coordinates.length > 0) {
    const bounds = new mapboxgl.LngLatBounds(
      coordinates[0] as [number, number],
      coordinates[0] as [number, number],
    );

    for (const coord of coordinates) {
      bounds.extend(coord as [number, number]);
    }

    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const padding = isMobile
      ? { top: 90, bottom: 130, left: 30, right: 30 }
      : { top: 120, bottom: 120, left: 100, right: 100 };

    map.fitBounds(bounds, {
      padding,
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
  isDraggable = false,
  dragTooltip?: string,
) {
  const el = document.createElement("div");
  el.className = cn(
    "group relative flex items-center justify-center rawaya-stop-marker select-none",
    isDraggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
  );

  const badgeBg = isOriginOrDest
    ? "text-white font-black ring-2 ring-white/80"
    : "text-white font-bold ring-2 ring-white/40";

  const tooltipText = dragTooltip ? `${name} • ${dragTooltip}` : name;

  el.innerHTML = `
    <div class="flex size-6 items-center justify-center rounded-full text-[11px] border-2 border-white shadow-none transition-transform duration-200 group-hover:scale-125 ${badgeBg}" style="background-color: ${color};">
      ${stopNumber}
    </div>
    <div class="pointer-events-none absolute bottom-full mb-2 hidden whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/95 px-2.5 py-1 text-xs font-bold text-foreground backdrop-blur-xl shadow-none group-hover:block z-50">
      ${tooltipText}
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

function createTargetPinElement(
  label: string,
  color: string = "#0075ff",
  iconSvg?: string,
) {
  const el = document.createElement("div");
  el.className =
    "rawaya-map-marker rawaya-target-pin group relative flex flex-col items-center cursor-grab active:cursor-grabbing select-none z-50";
  el.style.width = "36px";
  el.style.height = "42px";

  const resolvedIcon = iconSvg || getCategorySvg("default");

  el.innerHTML = `
    <div class="relative flex flex-col items-center origin-bottom transition-transform duration-200 ease-out group-hover:scale-115">
      <!-- Floating Tooltip Label -->
      <div class="pointer-events-none absolute -top-8 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-zinc-900/90 px-2.5 py-0.5 text-[11px] font-bold text-foreground dark:text-zinc-100 shadow-none z-50 backdrop-blur-md">
        ${label}
      </div>

      <!-- Marker Pin Head (matching map place markers) -->
      <div class="relative flex items-center justify-center size-9 rounded-full shadow-none border border-white/70 dark:border-zinc-800 transition-transform text-white" style="background-color: ${color};">
        <span class="absolute -inset-2 rounded-full animate-ping opacity-50 pointer-events-none" style="background-color: ${color};"></span>
        <div class="size-4 flex items-center justify-center">
          ${resolvedIcon}
        </div>
      </div>

      <!-- Marker Pin Point -->
      <div class="size-2.5 -mt-1.5 rotate-45 border-r border-b border-white/70 dark:border-zinc-800 shadow-none" style="background-color: ${color};"></div>
    </div>
  `;
  return el;
}



export default function MapView({
  places,
  categories,
  selectedCategoryId,
  onSelectCategory,
  totalCount,
  className,
  showcaseMode = false,
  externalCommand,
  onUserInteraction,
}: MapViewProps) {
  const t = useTranslations("map");
  const siteT = useTranslations("site");
  const uiLocale = useLocale();
  const { resolvedTheme } = useTheme();

  const onUserInteractionRef = useRef(onUserInteraction);
  useEffect(() => {
    onUserInteractionRef.current = onUserInteraction;
  }, [onUserInteraction]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const markersMapRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const stopMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);

  // Target pin & drawn stops refs for add/edit modes
  const targetPinMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const lastTargetPlaceIdRef = useRef<string | null>(null);
  const drawnStopMarkersRef = useRef<mapboxgl.Marker[]>([]);

  // Map ready state
  const [isMapReady, setIsMapReady] = useState(false);

  // Interaction Mode State
  const [mapMode, setMapMode] = useState<MapMode>("NORMAL");
  const activeModeRef = useRef<MapMode>("NORMAL");
  useEffect(() => {
    activeModeRef.current = mapMode;
  }, [mapMode]);

  // URL searchParams & navigation routing
  const searchParams = useSearchParams();
  const router = useRouter();

  const actionParam = searchParams.get("action");
  const placeIdParam = searchParams.get("placeId");
  const fromParam = searchParams.get("from");
  const isFromStudio = fromParam === "studio";

  const [isReSelectingCoords, setIsReSelectingCoords] = useState(false);
  const isReSelectingCoordsRef = useRef(false);
  useEffect(() => {
    isReSelectingCoordsRef.current = isReSelectingCoords;
  }, [isReSelectingCoords]);

  // Selected Location for Place Add/Edit
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [editingPlace, setEditingPlace] = useState<PlaceFlatView | null>(null);

  // Drawn Stops for Transport Route Add/Edit
  const [editingTransportRoute, setEditingTransportRoute] =
    useState<TransportRouteDetailView | null>(null);
  const [drawnStops, setDrawnStops] = useState<DrawnStop[]>([]);
  const drawnStopsRef = useRef<DrawnStop[]>([]);
  useEffect(() => {
    drawnStopsRef.current = drawnStops;
  }, [drawnStops]);

  // Mutations
  const createPlaceMutation = useCreatePlace();
  const updatePlaceMutation = useUpdatePlace();
  const deletePlaceMutation = useDeletePlace();

  const createRouteMutation = useCreateTransportRoute();
  const updateRouteMutation = useUpdateTransportRoute();
  const deleteRouteMutation = useDeleteTransportRoute();
  const updateRouteStopsMutation = useUpdateRouteStops();

  // Selected place state & connected transit routes
  const [selectedPlace, setSelectedPlace] = useState<PlaceFlatView | null>(null);
  const [isRoutesCardOpen, setIsRoutesCardOpen] = useState(true);
  const [prevSelectedPlaceId, setPrevSelectedPlaceId] = useState<string | null>(null);

  const currentPlaceId = selectedPlace?.id ?? null;
  if (currentPlaceId !== prevSelectedPlaceId) {
    setPrevSelectedPlaceId(currentPlaceId);
    if (selectedPlace) {
      setIsRoutesCardOpen(true);
    }
  }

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

  // Selected transit route state
  const [selectedTransitRouteSlug, setSelectedTransitRouteSlug] = useState<string | null>(null);
  const selectedTransitRouteSlugRef = useRef<string | null>(null);
  useEffect(() => {
    selectedTransitRouteSlugRef.current = selectedTransitRouteSlug;
  }, [selectedTransitRouteSlug]);
  const { data: selectedTransitRoute } = useTransportRouteDetail(
    selectedTransitRouteSlug,
    uiLocale,
  );

  // Fetch all transport routes to identify genuine stations vs intermediate transit stops
  const { data: routesData } = useTransportRoutes({
    locale: uiLocale,
    limit: 100,
  });
  const transportRoutes = routesData?.items || [];

  // Filter out intermediate transit stops so only real places & actual transport stations appear on the main map.
  // Transit stops are only shown in direction time (when a route is selected/inspected).
  const visiblePlaces = useMemo(() => {
    return places.filter((place) => isStationOrStandardPlace(place, transportRoutes));
  }, [places, transportRoutes]);

  const selectedPlaceRef = useRef<PlaceFlatView | null>(null);
  useEffect(() => {
    selectedPlaceRef.current = selectedPlace;
  }, [selectedPlace]);

  const currentZoomTierRef = useRef<ZoomTier>("MEDIUM");
  const visiblePlacesMapRef = useRef<Map<string, PlaceFlatView>>(new Map());
  useEffect(() => {
    visiblePlacesMapRef.current = new Map(visiblePlaces.map((p) => [p.id, p]));
  }, [visiblePlaces]);

  const updateMarkerRepresentations = useCallback((zoomLevel: number) => {
    const selectedId = selectedPlaceRef.current?.id;
    markersMapRef.current.forEach((marker, placeId) => {
      const place = visiblePlacesMapRef.current.get(placeId);
      if (!place) return;
      const isSelected = selectedId === place.id;
      const visibility = evaluateMarkerVisibility(place, zoomLevel, { isSelected });
      updatePlaceMarkerElement(marker.getElement(), place, visibility, isSelected);
    });
  }, []);

  // Map viewport & style state
  const [is3D, setIs3D] = useState(false);
  const [customStyle, setCustomStyle] = useState<MapStyleKey | null>(null);
  const currentStyle: MapStyleKey = customStyle ?? (resolvedTheme === "dark" ? "dark" : "light");
  const activeStyleRef = useRef<MapStyleKey>(currentStyle);

  // Directions & Routing state
  const [isNavigating, setIsNavigating] = useState(false);
  const isNavigatingRef = useRef(false);
  useEffect(() => {
    isNavigatingRef.current = isNavigating;
  }, [isNavigating]);

  // Pending place conflict when user selects another place while navigating or inspecting transit route
  const [pendingPlaceForConflict, setPendingPlaceForConflict] =
    useState<PlaceFlatView | null>(null);

  const [transportMode, setTransportMode] = useState<TransportMode>("driving");
  const [routeData, setRouteData] = useState<RouteSummary | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Live Navigation State
  const baseRouteRef = useRef<RouteSummary | null>(null);
  const lastRouteFetchTimeRef = useRef<number>(0);
  const lastRouteFetchCoordsRef = useRef<Coordinates | null>(null);
  const isFetchingRouteRef = useRef<boolean>(false);
  const [isTrackingUser, setIsTrackingUser] = useState(true);
  const [isArrived, setIsArrived] = useState(false);
  const [isRerouting, setIsRerouting] = useState(false);
  const [liveRouteStats, setLiveRouteStats] = useState<{
    distanceKm: number;
    durationMinutes: number;
  } | null>(null);

  // Geolocation
  const {
    location: userLocation,
    loading: isLocating,
    error: locationError,
    errorCode: locationErrorCode,
    requestLocation,
    startWatchingLocation,
    stopWatchingLocation,
    clearLocation,
  } = useUserLocation();

  // Location permission & GPS enforcement dialog
  const [showLocationDialog, setShowLocationDialog] = useState(false);
  const [activeLocationErrorCode, setActiveLocationErrorCode] =
    useState<LocationErrorCode | null>(null);
  const [pendingDirectionPlace, setPendingDirectionPlace] =
    useState<PlaceFlatView | null>(null);

  // Stop directions confirmation dialog (button click or GPS lost)
  const [showStopDirectionsDialog, setShowStopDirectionsDialog] = useState(false);
  const [stopDirectionsTrigger, setStopDirectionsTrigger] =
    useState<StopDirectionsTrigger>("BUTTON");

  // Handle adding an existing place marker as a stop during Transport Drawing
  const handleAddExistingPlaceAsStop = useCallback((place: PlaceFlatView) => {
    setDrawnStops((prev) => {
      // Prevent duplicate consecutively
      if (prev.length > 0 && prev[prev.length - 1].placeId === place.id) {
        return prev;
      }
      const isFirst = prev.length === 0;
      const newStop: DrawnStop = {
        tempId: `stop-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        placeId: place.id,
        name: place.name || t("unnamedPlace") || "Place",
        nameAr: place.name || undefined,
        nameEn: place.name || undefined,
        longitude: place.longitude,
        latitude: place.latitude,
        stopType: isFirst ? "ORIGIN" : "REGULAR",
      };
      const updated = [...prev, newStop];
      return updated.map((s, idx) => {
        if (idx === 0) return { ...s, stopType: "ORIGIN" };
        if (idx === updated.length - 1 && updated.length > 1) {
          return { ...s, stopType: "DESTINATION" };
        }
        return { ...s, stopType: "REGULAR" };
      });
    });
  }, []);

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
      currentZoomTierRef.current = getZoomTier(map.getZoom());
    });

    map.on("zoom", () => {
      const currentZoom = map.getZoom();
      const tier = getZoomTier(currentZoom);
      if (tier !== currentZoomTierRef.current) {
        currentZoomTierRef.current = tier;
        updateMarkerRepresentations(currentZoom);
      }
    });

    map.on("zoomend", () => {
      const currentZoom = map.getZoom();
      currentZoomTierRef.current = getZoomTier(currentZoom);
      updateMarkerRepresentations(currentZoom);
      onUserInteractionRef.current?.("zoom");
    });

    map.on("dragstart", () => {
      setIsTrackingUser(false);
    });

    map.on("dragend", () => {
      onUserInteractionRef.current?.("pan");
    });

    map.on("touchstart", () => {
      setIsTrackingUser(false);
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
      const mode = activeModeRef.current;

      if (
        mode === "PLACE_SELECTING" ||
        (mode === "PLACE_EDITING" && isReSelectingCoordsRef.current)
      ) {
        const coords: [number, number] = [e.lngLat.lng, e.lngLat.lat];
        setSelectedCoords(coords);
        return;
      }

      if (mode === "TRANSPORT_DRAWING") {
        const originalTarget = e.originalEvent.target as HTMLElement | null;
        if (originalTarget && originalTarget.closest(".rawaya-map-marker")) {
          return; // Handled by marker callback
        }
        const currentStops = drawnStopsRef.current;
        const isFirst = currentStops.length === 0;
        const stopNum = currentStops.length + 1;
        const newStop: DrawnStop = {
          tempId: `stop-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          name: `${t("intermediateStop")} ${stopNum}`,
          nameAr: `محطة توقف ${stopNum}`,
          nameEn: `Transit Stop ${stopNum}`,
          longitude: Number(e.lngLat.lng.toFixed(6)),
          latitude: Number(e.lngLat.lat.toFixed(6)),
          stopType: isFirst ? "ORIGIN" : "REGULAR",
        };
        const updated = [...currentStops, newStop];
        setDrawnStops(
          updated.map((s, idx) => {
            if (idx === 0) return { ...s, stopType: "ORIGIN" };
            if (idx === updated.length - 1 && updated.length > 1) {
              return { ...s, stopType: "DESTINATION" };
            }
            return { ...s, stopType: "REGULAR" };
          }),
        );
        return;
      }

      const originalTarget = e.originalEvent.target as HTMLElement | null;
      if (
        originalTarget &&
        (originalTarget.closest(".rawaya-map-marker") ||
          originalTarget.closest(".rawaya-stop-marker") ||
          originalTarget.closest(".rawaya-target-pin"))
      ) {
        return;
      }

      // If directions or transit route are active, keep bottom sheet open on empty map tap
      if (isNavigatingRef.current || selectedTransitRouteSlugRef.current) {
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
      drawnStopMarkersRef.current.forEach((m) => m.remove());
      drawnStopMarkersRef.current = [];
      if (targetPinMarkerRef.current) {
        targetPinMarkerRef.current.remove();
        targetPinMarkerRef.current = null;
      }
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
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps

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
  }, [currentStyle, isMapReady, selectedTransitRoute, routeData]);

  // Synchronize Point-to-Point Navigation Route changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (routeData) {
      setupRouteLayers(map);
      renderRouteOnMap(map, routeData.geometry, "#0075ff");
    } else if (
      !selectedTransitRoute &&
      mapMode !== "TRANSPORT_DRAWING" &&
      mapMode !== "TRANSPORT_EDITING"
    ) {
      clearRouteFromMap(map);
    }
  }, [routeData, isMapReady, selectedTransitRoute, mapMode]);

  // Synchronize Transit Route Line & Stop Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    // Clear previous stop markers
    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];

    if (selectedTransitRoute && mapMode === "NORMAL") {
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
    } else if (
      !routeData &&
      mapMode !== "TRANSPORT_DRAWING" &&
      mapMode !== "TRANSPORT_EDITING"
    ) {
      clearRouteFromMap(map);
    }
  }, [selectedTransitRoute, isMapReady, routeData, mapMode]);

  // Synchronize draggable target pin for place selection and editing
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (mapMode === "PLACE_SELECTING" || mapMode === "PLACE_EDITING") {
      if (selectedCoords) {
        const placeId = editingPlace?.id || null;
        if (targetPinMarkerRef.current && lastTargetPlaceIdRef.current !== placeId) {
          targetPinMarkerRef.current.remove();
          targetPinMarkerRef.current = null;
        }
        lastTargetPlaceIdRef.current = placeId;

        if (!targetPinMarkerRef.current) {
          const targetColor = editingPlace?.category?.color || "#0075ff";
          const targetIcon = getCategorySvg(editingPlace?.category?.icon);
          const el = createTargetPinElement(
            editingPlace?.name || t("selectedLocation") || "Target Pin",
            targetColor,
            targetIcon,
          );
          const marker = new mapboxgl.Marker({
            element: el,
            draggable: true,
            anchor: "bottom",
          })
            .setLngLat(selectedCoords)
            .addTo(map);

          marker.on("drag", () => {
            const lngLat = marker.getLngLat();
            setSelectedCoords([
              Number(lngLat.lng.toFixed(6)),
              Number(lngLat.lat.toFixed(6)),
            ]);
          });

          marker.on("dragend", () => {
            const lngLat = marker.getLngLat();
            setSelectedCoords([
              Number(lngLat.lng.toFixed(6)),
              Number(lngLat.lat.toFixed(6)),
            ]);
          });

          targetPinMarkerRef.current = marker;
        } else {
          const current = targetPinMarkerRef.current.getLngLat();
          if (
            Math.abs(current.lng - selectedCoords[0]) > 0.00001 ||
            Math.abs(current.lat - selectedCoords[1]) > 0.00001
          ) {
            targetPinMarkerRef.current.setLngLat(selectedCoords);
          }
        }
      }
    } else {
      lastTargetPlaceIdRef.current = null;
      if (targetPinMarkerRef.current) {
        targetPinMarkerRef.current.remove();
        targetPinMarkerRef.current = null;
      }
    }
  }, [mapMode, selectedCoords, isMapReady, editingPlace, t]);

  // Synchronize drawn stop markers & temporary line for transport route drawing
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (mapMode === "TRANSPORT_DRAWING" || mapMode === "TRANSPORT_EDITING") {
      // Clear previous drawn stop markers
      drawnStopMarkersRef.current.forEach((m) => m.remove());
      drawnStopMarkersRef.current = [];

      drawnStops.forEach((stop, idx) => {
        const isOrigin = idx === 0;
        const isDestination = idx === drawnStops.length - 1 && drawnStops.length > 1;
        const stopColor = isOrigin
          ? "#10b981"
          : isDestination
            ? "#ef4444"
            : "#3b82f6";

        const isLinkedToPlace = Boolean(stop.placeId);
        const canDrag = !isLinkedToPlace;

        const el = createStopMarkerElement(
          idx + 1,
          stop.name,
          isOrigin || isDestination,
          stopColor,
          () => {
            map.flyTo({
              center: [stop.longitude, stop.latitude],
              zoom: 15.5,
              duration: 600,
            });
          },
          canDrag,
          isLinkedToPlace ? `🔒 ${t("linkedPlaceFixed")}` : t("dragStopToAdjust"),
        );

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: canDrag,
          anchor: "center",
        })
          .setLngLat([stop.longitude, stop.latitude])
          .addTo(map);

        if (canDrag) {
          marker.on("drag", () => {
            const lngLat = marker.getLngLat();
            const source = map.getSource(ROUTE_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
            if (source && drawnStopsRef.current.length >= 2) {
              const currentCoordinates = drawnStopsRef.current.map((s, sIdx) =>
                sIdx === idx ? [lngLat.lng, lngLat.lat] : [s.longitude, s.latitude],
              );
              source.setData({
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: currentCoordinates,
                },
              });
            }
          });

          marker.on("dragend", () => {
            const lngLat = marker.getLngLat();
            const newLng = Number(lngLat.lng.toFixed(6));
            const newLat = Number(lngLat.lat.toFixed(6));
            setDrawnStops((prev) =>
              prev.map((s, sIdx) => {
                if (sIdx !== idx) return s;
                return {
                  ...s,
                  placeId: undefined,
                  longitude: newLng,
                  latitude: newLat,
                };
              }),
            );
          });
        }

        drawnStopMarkersRef.current.push(marker);
      });

      // Connect stops with high-accuracy street-following polyline
      if (drawnStops.length >= 2) {
        setupRouteLayers(map);
        const lineString: GeoJSON.LineString = {
          type: "LineString",
          coordinates: drawnStops.map((s) => [s.longitude, s.latitude]),
        };
        renderRouteOnMap(map, lineString, "#3b82f6", false);

        let isCancelled = false;
        fetchMultiStopMapboxRoute(drawnStops).then((streetResult) => {
          if (!isCancelled && streetResult && mapInstanceRef.current) {
            renderRouteOnMap(mapInstanceRef.current, streetResult.geometry, "#3b82f6", false);
          }
        });

        return () => {
          isCancelled = true;
        };
      } else if (!selectedTransitRoute && !routeData) {
        clearRouteFromMap(map);
      }
    } else {
      drawnStopMarkersRef.current.forEach((m) => m.remove());
      drawnStopMarkersRef.current = [];
    }
  }, [mapMode, drawnStops, isMapReady, selectedTransitRoute, routeData]);

  // Safe place selection handler with directions/transit route conflict check
  const handleAttemptSelectPlace = useCallback(
    (place: PlaceFlatView) => {
      const isNavActive = isNavigatingRef.current;
      const isCurrentDest = place.id === selectedPlaceRef.current?.id;
      const isTransitRouteActive = Boolean(selectedTransitRouteSlugRef.current);

      if ((isNavActive && !isCurrentDest) || isTransitRouteActive) {
        setPendingPlaceForConflict(place);
        return;
      }
      setSelectedPlace(place);
      onUserInteractionRef.current?.("marker");
      mapInstanceRef.current?.flyTo({
        center: [place.longitude, place.latitude],
        zoom: Math.max(mapInstanceRef.current?.getZoom() || 14.5, 14.5),
        duration: 800,
      });
    },
    [],
  );

  // Update Place Markers (only genuine stations and standard places are rendered on main map)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    const currentZoom = map.getZoom();
    const currentMarkerIds = new Set<string>();

    visiblePlaces.forEach((place) => {
      currentMarkerIds.add(place.id);
      const isSelected = selectedPlace?.id === place.id;
      const existing = markersMapRef.current.get(place.id);
      const visibility = evaluateMarkerVisibility(place, currentZoom, { isSelected });

      if (existing) {
        // High performance: update existing DOM element in place
        updatePlaceMarkerElement(existing.getElement(), place, visibility, isSelected);
      } else {
        const el = createPlaceMarkerElement(
          place,
          isSelected,
          (p) => {
            if (activeModeRef.current === "TRANSPORT_DRAWING") {
              handleAddExistingPlaceAsStop(p);
              return;
            }
            handleAttemptSelectPlace(p);
          },
          visibility,
        );

        const marker = new mapboxgl.Marker({
          element: el,
          anchor: "bottom",
        })
          .setLngLat([place.longitude, place.latitude])
          .addTo(map);

        markersMapRef.current.set(place.id, marker);
      }
    });

    markersMapRef.current.forEach((marker, id) => {
      if (!currentMarkerIds.has(id)) {
        marker.remove();
        markersMapRef.current.delete(id);
      }
    });
  }, [isMapReady, visiblePlaces, selectedPlace, handleAddExistingPlaceAsStop, handleAttemptSelectPlace]);

  // Camera animation when selected category changes or places filter
  const prevSelectedCategoryRef = useRef<string | undefined>(selectedCategoryId);
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isMapReady) return;

    if (selectedCategoryId && visiblePlaces.length > 0) {
      if (visiblePlaces.length === 1) {
        map.flyTo({
          center: [visiblePlaces[0].longitude, visiblePlaces[0].latitude],
          zoom: 15,
          duration: 900,
        });
      } else {
        const bounds = new mapboxgl.LngLatBounds();
        visiblePlaces.forEach((p) => {
          bounds.extend([p.longitude, p.latitude]);
        });

    map.fitBounds(bounds, {
          padding: { top: 120, bottom: 100, left: 80, right: 80 },
          maxZoom: 15.5,
          duration: 900,
        });
      }
    } else if (prevSelectedCategoryRef.current && !selectedCategoryId) {
      // Reverted from a category filter to All Places
      map.flyTo({
        center: DAMIETTA_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
        duration: 900,
      });
    }

    prevSelectedCategoryRef.current = selectedCategoryId;
  }, [selectedCategoryId, visiblePlaces, isMapReady]);

  // Update User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!userLocation) {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      return;
    }

    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([userLocation.longitude, userLocation.latitude]);
    } else {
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

      if (!isNavigating) {
        map.flyTo({
          center: [userLocation.longitude, userLocation.latitude],
          zoom: 14.5,
          duration: 1000,
        });
      }
    }
  }, [userLocation, isNavigating]);

  // Request route calculation - strictly requires valid origin coordinates (no silent Damietta fallback)
  const calculateRoute = useCallback(
    async (
      dest: PlaceFlatView,
      mode: TransportMode = transportMode,
      originCoords: Coordinates | null = userLocation,
    ) => {
      if (!originCoords) {
        setRouteError(t("locationUnavailable"));
        return;
      }

      setIsRouteLoading(true);
      setRouteError(null);

      try {
        const origin: RouteCoordinates = {
          latitude: originCoords.latitude,
          longitude: originCoords.longitude,
        };

        const destination: RouteCoordinates = {
          latitude: dest.latitude,
          longitude: dest.longitude,
        };

        const result = await fetchMapboxRoute(origin, destination, mode);

        if (result) {
          baseRouteRef.current = result;
          lastRouteFetchTimeRef.current = Date.now();
          lastRouteFetchCoordsRef.current = originCoords;
          setRouteData(result);
          setLiveRouteStats({
            distanceKm: result.distanceKm,
            durationMinutes: result.durationMinutes,
          });
          setIsArrived(false);
          setIsRerouting(false);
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

  const handleRecenterOnUser = useCallback(() => {
    if (!mapInstanceRef.current || !userLocation) return;
    setIsTrackingUser(true);
    mapInstanceRef.current.easeTo({
      center: [userLocation.longitude, userLocation.latitude],
      zoom: Math.max(mapInstanceRef.current.getZoom(), 15),
      duration: 800,
    });
  }, [userLocation]);

  const handleLocationUpdateWhileNavigating = useCallback(
    (coords: Coordinates) => {
      if (!selectedPlaceRef.current) return;
      const destPlace = selectedPlaceRef.current;
      const destCoords: RouteCoordinates = {
        latitude: destPlace.latitude,
        longitude: destPlace.longitude,
      };

      // 1. Check arrival (< 25m)
      if (hasArrivedAtDestination(coords, destCoords, 25)) {
        setIsArrived(true);
        setLiveRouteStats({ distanceKm: 0, durationMinutes: 0 });
        if (mapInstanceRef.current) {
          clearRouteFromMap(mapInstanceRef.current);
        }
        return;
      }

      setIsArrived(false);

      const baseRoute = baseRouteRef.current;
      if (!baseRoute || !baseRoute.geometry?.coordinates?.length) return;

      // 2. Project onto polyline
      const match = findClosestPointOnPolyline(
        baseRoute.geometry.coordinates as [number, number][],
        coords,
      );

      if (!match) return;

      const offRoute = isOffRoute(match.distanceToPolylineMeters, 50);
      const now = Date.now();
      const timeSinceLastFetch = now - lastRouteFetchTimeRef.current;

      const distFromLastFetch = lastRouteFetchCoordsRef.current
        ? calculateDistanceMeters(
            coords.latitude,
            coords.longitude,
            lastRouteFetchCoordsRef.current.latitude,
            lastRouteFetchCoordsRef.current.longitude,
          )
        : Infinity;

      // 3. Re-route if off-route or moved significantly (>45m) with 5s rate limit
      if (
        (offRoute || distFromLastFetch > 45) &&
        timeSinceLastFetch > 5000 &&
        !isFetchingRouteRef.current
      ) {
        isFetchingRouteRef.current = true;
        setIsRerouting(true);
        lastRouteFetchTimeRef.current = now;
        lastRouteFetchCoordsRef.current = coords;

        fetchMapboxRoute(
          { latitude: coords.latitude, longitude: coords.longitude },
          destCoords,
          transportMode,
        )
          .then((newRoute) => {
            if (newRoute) {
              baseRouteRef.current = newRoute;
              setRouteData(newRoute);
              setLiveRouteStats({
                distanceKm: newRoute.distanceKm,
                durationMinutes: newRoute.durationMinutes,
              });
              if (mapInstanceRef.current) {
                renderRouteOnMap(mapInstanceRef.current, newRoute.geometry);
              }
            }
          })
          .catch(() => {
            // Keep current route on network failure
          })
          .finally(() => {
            isFetchingRouteRef.current = false;
            setIsRerouting(false);
          });
      } else if (!offRoute) {
        // 4. On-route: immediately update sliced polyline on the map
        if (mapInstanceRef.current) {
          renderRouteOnMap(mapInstanceRef.current, {
            type: "LineString",
            coordinates: match.remainingCoordinates,
          });
        }

        // Live remaining distance & ETA
        const remKm = Math.round((match.remainingDistanceMeters / 1000) * 10) / 10;
        const remMins = calculateRemainingEtaMinutes(
          match.remainingDistanceMeters,
          baseRoute,
        );
        setLiveRouteStats({
          distanceKm: remKm,
          durationMinutes: remMins,
        });
      }

      // 5. Camera follow if tracking enabled
      if (isTrackingUser && mapInstanceRef.current) {
        mapInstanceRef.current.easeTo({
          center: [coords.longitude, coords.latitude],
          duration: 600,
        });
      }
    },
    [transportMode, isTrackingUser],
  );

  const handleStartDirections = async (place: PlaceFlatView) => {
    let currentCoords = userLocation;

    if (!currentCoords) {
      try {
        currentCoords = await requestLocation();
      } catch (err: unknown) {
        const errorObj = err as { code?: LocationErrorCode };
        setActiveLocationErrorCode(errorObj?.code || "PERMISSION_DENIED");
        setPendingDirectionPlace(place);
        setShowLocationDialog(true);
        setIsNavigating(false);
        return;
      }
    }

    if (!currentCoords) {
      setActiveLocationErrorCode("POSITION_UNAVAILABLE");
      setPendingDirectionPlace(place);
      setShowLocationDialog(true);
      setIsNavigating(false);
      return;
    }

    setIsNavigating(true);
    setIsTrackingUser(true);
    setIsArrived(false);
    calculateRoute(place, transportMode, currentCoords);
    startWatchingLocation(
      (newCoords) => {
        handleLocationUpdateWhileNavigating(newCoords);
      },
      () => {
        setStopDirectionsTrigger("GPS_LOST");
        setShowStopDirectionsDialog(true);
      },
    );
  };

  const handleRetryLocation = async () => {
    try {
      const coords = await requestLocation();
      setShowLocationDialog(false);
      setActiveLocationErrorCode(null);
      if (pendingDirectionPlace) {
        setIsNavigating(true);
        setIsTrackingUser(true);
        setIsArrived(false);
        calculateRoute(pendingDirectionPlace, transportMode, coords);
        startWatchingLocation(
          (newCoords) => {
            handleLocationUpdateWhileNavigating(newCoords);
          },
          () => {
            setStopDirectionsTrigger("GPS_LOST");
            setShowStopDirectionsDialog(true);
          },
        );
        setPendingDirectionPlace(null);
      }
    } catch (err: unknown) {
      const errorObj = err as { code?: LocationErrorCode };
      setActiveLocationErrorCode(errorObj?.code || "PERMISSION_DENIED");
    }
  };

  const handleClearLocationClick = () => {
    if (isNavigating) {
      setStopDirectionsTrigger("BUTTON");
      setShowStopDirectionsDialog(true);
      return;
    }
    clearLocation();
  };

  const handleConfirmStopDirections = () => {
    setShowStopDirectionsDialog(false);
    handleExitRoute();
    clearLocation();
  };

  const handleKeepDirections = () => {
    setShowStopDirectionsDialog(false);
    if (stopDirectionsTrigger === "GPS_LOST") {
      setActiveLocationErrorCode("POSITION_UNAVAILABLE");
      setShowLocationDialog(true);
    }
  };

  const handleSelectTransportMode = (mode: TransportMode) => {
    setTransportMode(mode);
    if (selectedPlace && userLocation) {
      calculateRoute(selectedPlace, mode, userLocation);
    }
  };

  const handleExitRoute = () => {
    stopWatchingLocation();
    if (mapInstanceRef.current) {
      clearRouteFromMap(mapInstanceRef.current);
    }
    setRouteData(null);
    baseRouteRef.current = null;
    lastRouteFetchCoordsRef.current = null;
    setLiveRouteStats(null);
    setIsArrived(false);
    setIsRerouting(false);
    setIsTrackingUser(true);
    setIsNavigating(false);
    setRouteError(null);
  };

  const handleFitActiveRoute = () => {
    if (!mapInstanceRef.current || !routeData?.geometry?.coordinates?.length) return;
    const coordinates = routeData.geometry.coordinates;
    const bounds = new mapboxgl.LngLatBounds(
      coordinates[0] as [number, number],
      coordinates[0] as [number, number],
    );
    for (const coord of coordinates) {
      bounds.extend(coord as [number, number]);
    }
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    mapInstanceRef.current.fitBounds(bounds, {
      padding: isMobile
        ? { top: 90, bottom: 130, left: 30, right: 30 }
        : { top: 120, bottom: 120, left: 100, right: 100 },
      maxZoom: 16,
      duration: 800,
    });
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

  const handleConfirmSwitchPlace = () => {
    if (!pendingPlaceForConflict) return;
    const target = pendingPlaceForConflict;
    setPendingPlaceForConflict(null);
    if (isNavigating) {
      handleExitRoute();
    }
    if (selectedTransitRouteSlug) {
      handleClearTransitRoute();
    }
    setSelectedPlace(target);
    mapInstanceRef.current?.flyTo({
      center: [target.longitude, target.latitude],
      zoom: Math.max(mapInstanceRef.current?.getZoom() || 14.5, 15),
      duration: 800,
    });
  };

  const handleCancelSwitchPlace = () => {
    setPendingPlaceForConflict(null);
  };

  const handleFitTransitRoute = () => {
    if (!mapInstanceRef.current || !selectedTransitRoute) return;
    const coords = selectedTransitRoute.geometry?.coordinates ?? [];
    const stops = selectedTransitRoute.stops ?? [];
    if (!coords.length && !stops.length) return;

    const initialLng = coords.length ? coords[0][0] : stops[0]?.place?.longitude;
    const initialLat = coords.length ? coords[0][1] : stops[0]?.place?.latitude;
    if (initialLng === undefined || initialLat === undefined) return;

    const bounds = new mapboxgl.LngLatBounds(
      [initialLng, initialLat],
      [initialLng, initialLat],
    );

    for (const [lng, lat] of coords) {
      bounds.extend([lng, lat]);
    }
    for (const stop of stops) {
      if (stop.place) {
        bounds.extend([stop.place.longitude, stop.place.latitude]);
      }
    }

    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    mapInstanceRef.current.fitBounds(bounds, {
      padding: isMobile
        ? { top: 90, bottom: 130, left: 30, right: 30 }
        : { top: 120, bottom: 120, left: 100, right: 100 },
      maxZoom: 16,
      duration: 800,
    });
  };

  // Map Mode Handlers
  const handleStartAddPlace = () => {
    setSelectedPlace(null);
    setSelectedTransitRouteSlug(null);
    setEditingPlace(null);
    setSelectedCoords(DAMIETTA_CENTER);
    setMapMode("PLACE_SELECTING");
  };

  const handleStartAddTransportLine = () => {
    setSelectedPlace(null);
    setSelectedTransitRouteSlug(null);
    setEditingTransportRoute(null);
    setDrawnStops([]);
    setMapMode("TRANSPORT_DRAWING");
  };

  const handleEditPlace = (place: PlaceFlatView) => {
    setSelectedPlace(null);
    setSelectedTransitRouteSlug(null);
    setEditingPlace(place);
    setSelectedCoords([place.longitude, place.latitude]);
    setMapMode("PLACE_EDITING");
    mapInstanceRef.current?.flyTo({
      center: [place.longitude, place.latitude],
      zoom: 15.5,
      duration: 600,
    });
  };

  // Handle URL query parameters for ?action=new and ?action=edit&placeId=...
  const handledUrlParamsRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isMapReady) return;
    const paramKey = `${actionParam}-${placeIdParam}`;
    if (handledUrlParamsRef.current === paramKey) return;
    handledUrlParamsRef.current = paramKey;

    if (actionParam === "new") {
      queueMicrotask(() => {
        handleStartAddPlace();
      });
    } else if (actionParam === "edit" && placeIdParam) {
      const existing = places.find((p) => p.id === placeIdParam);
      if (existing) {
        queueMicrotask(() => {
          handleEditPlace(existing);
        });
      } else {
        getAdminPlace(placeIdParam)
          .then((placeData) => {
            if (placeData) {
              handleEditPlace(placeData);
            }
          })
          .catch(() => {
            toast.error(t("placeNotFound"));
          });
      }
    }
  }, [isMapReady, actionParam, placeIdParam, places, t]);

  const handleEditTransitRoute = (route: TransportRouteDetailView) => {
    setSelectedTransitRouteSlug(null);
    setSelectedPlace(null);
    setEditingTransportRoute(route);
    const initialStops: DrawnStop[] = (route.stops || []).map((s) => ({
      tempId: s.id,
      placeId: s.place?.id,
      name: s.place?.name || `Stop ${s.sequence}`,
      nameAr: s.place?.name || undefined,
      nameEn: s.place?.name || undefined,
      longitude: s.place ? s.place.longitude : DAMIETTA_CENTER[0],
      latitude: s.place ? s.place.latitude : DAMIETTA_CENTER[1],
      stopType: s.stopType,
      timeFromStartMinutes: s.timeFromStartMinutes || undefined,
      fareFromOrigin: s.fareFromOrigin || undefined,
      notes: s.notes || undefined,
    }));
    setDrawnStops(initialStops);
    setMapMode("TRANSPORT_DRAWING");
  };

  const handleDeletePlace = async (place: PlaceFlatView) => {
    try {
      await deletePlaceMutation.mutateAsync(place.id);
      toast.success(t("placeDeletedSuccess"));
      setSelectedPlace(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("errorOccurred");
      toast.error(message);
    }
  };

  const handleDeleteTransitRoute = async (route: TransportRouteDetailView) => {
    try {
      await deleteRouteMutation.mutateAsync(route.id);
      toast.success(t("routeDeletedSuccess"));
      setSelectedTransitRouteSlug(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("errorOccurred");
      toast.error(message);
    }
  };

  const handleCancelMode = () => {
    setMapMode("NORMAL");
    setIsReSelectingCoords(false);
    setSelectedCoords(null);
    setEditingPlace(null);
    setEditingTransportRoute(null);
    setDrawnStops([]);
    if (targetPinMarkerRef.current) {
      targetPinMarkerRef.current.remove();
      targetPinMarkerRef.current = null;
    }
    drawnStopMarkersRef.current.forEach((m) => m.remove());
    drawnStopMarkersRef.current = [];
    if (mapInstanceRef.current && !selectedTransitRoute && !routeData) {
      clearRouteFromMap(mapInstanceRef.current);
    }
    if (isFromStudio) {
      router.push("/studio/places");
    }
  };

  const handleContinueFromMode = () => {
    if (mapMode === "PLACE_SELECTING") {
      if (!selectedCoords) return;
      setMapMode("PLACE_EDITING");
    } else if (mapMode === "TRANSPORT_DRAWING") {
      if (drawnStops.length < 2) return;
      setMapMode("TRANSPORT_EDITING");
    }
  };

  const handleRemoveDrawnStop = (index: number) => {
    setDrawnStops((prev) => {
      const updated = prev.filter((_, idx) => idx !== index);
      return updated.map((s, idx) => {
        if (idx === 0) return { ...s, stopType: "ORIGIN" };
        if (idx === updated.length - 1 && updated.length > 1) {
          return { ...s, stopType: "DESTINATION" };
        }
        return { ...s, stopType: "REGULAR" };
      });
    });
  };

  const handleReorderDrawnStops = (newStops: DrawnStop[]) => {
    const updated = newStops.map((s, idx) => {
      if (idx === 0) return { ...s, stopType: "ORIGIN" as const };
      if (idx === newStops.length - 1 && newStops.length > 1) {
        return { ...s, stopType: "DESTINATION" as const };
      }
      return { ...s, stopType: "REGULAR" as const };
    });
    setDrawnStops(updated);
  };

  const handleUpdateDrawnStop = (index: number, updatedStop: Partial<DrawnStop>) => {
    setDrawnStops((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, ...updatedStop } : s)),
    );
  };

  const handlePreviewPlaceFromTransport = useCallback(
    (place: PlaceFlatView) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
      const isRtl = uiLocale === "ar";

      map.flyTo({
        center: [place.longitude, place.latitude],
        zoom: 13.8,
        duration: 1000,
        padding: isMobile
          ? { top: 80, bottom: 260, left: 20, right: 20 }
          : isRtl
            ? { top: 60, bottom: 60, right: 460, left: 60 }
            : { top: 60, bottom: 60, left: 460, right: 60 },
      });
    },
    [uiLocale],
  );

  const handleSavePlace = async (body: CreatePlaceBody) => {
    try {
      if (editingPlace) {
        await updatePlaceMutation.mutateAsync({ id: editingPlace.id, body });
        toast.success(t("placeUpdatedSuccess"));
      } else {
        await createPlaceMutation.mutateAsync(body);
        toast.success(t("placeCreatedSuccess"));
      }
      if (isFromStudio) {
        router.push("/studio/places");
      } else {
        handleCancelMode();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("errorOccurred");
      toast.error(msg);
      throw err;
    }
  };

  const handleSaveTransportRoute = async (body: CreateTransportRouteBody) => {
    try {
      if (editingTransportRoute) {
        const updated = await updateRouteMutation.mutateAsync({
          id: editingTransportRoute.id,
          body,
        });
        toast.success(t("routeUpdatedSuccess"));
        handleCancelMode();
        setSelectedTransitRouteSlug(updated.slug || editingTransportRoute.slug);
      } else {
        const created = await createRouteMutation.mutateAsync(body);
        toast.success(t("routeCreatedSuccess"));
        handleCancelMode();
        setSelectedTransitRouteSlug(created.slug);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("errorOccurred");
      toast.error(msg);
      throw err;
    }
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
    if (isNavigating && userLocation) {
      handleRecenterOnUser();
      return;
    }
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
    onUserInteractionRef.current?.("style");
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
    onUserInteractionRef.current?.("pan");
    mapInstanceRef.current.flyTo({
      center: coords,
      zoom,
      pitch,
      duration: 1200,
    });
  };

  const handleSelectStyle = (styleKey: MapStyleKey) => {
    setCustomStyle(styleKey);
    onUserInteractionRef.current?.("style");
  };

  const handleSelectPlaceFromSearch = (place: PlaceFlatView) => {
    onUserInteractionRef.current?.("search");
    handleAttemptSelectPlace(place);
  };

  // Synchronize external showcase commands (if provided)
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !externalCommand) return;
    const map = mapInstanceRef.current;
    switch (externalCommand.type) {
      case "flyToPreset":
        map.flyTo({
          center: externalCommand.coords,
          zoom: externalCommand.zoom,
          pitch: externalCommand.pitch ?? 0,
          duration: 1200,
        });
        break;
      case "selectPlace": {
        const place = places.find((p) => p.id === externalCommand.placeId);
        if (place) {
          handleAttemptSelectPlace(place);
        }
        break;
      }
      case "selectCategory":
        onSelectCategory(externalCommand.categoryId);
        break;
      case "toggle3D":
        queueMicrotask(() => {
          setIs3D(externalCommand.is3D);
        });
        map.easeTo({
          pitch: externalCommand.is3D ? 55 : 0,
          bearing: externalCommand.is3D ? -20 : 0,
          duration: 800,
        });
        break;
      case "setStyle":
        queueMicrotask(() => {
          setCustomStyle(externalCommand.style);
        });
        break;
      case "resetView":
        map.flyTo({
          center: DAMIETTA_CENTER,
          zoom: DEFAULT_MAP_ZOOM,
          pitch: 0,
          bearing: 0,
          duration: 1000,
        });
        queueMicrotask(() => {
          setIs3D(false);
        });
        break;
    }
  }, [externalCommand, isMapReady, places, handleAttemptSelectPlace, onSelectCategory]);

  return (
    <div
      className={`relative size-full overflow-hidden bg-muted/20 select-none ${className || ""}`}
    >
      {/* Mapbox Canvas Container */}
      <div ref={mapContainerRef} className="size-full z-0" />

      {/* Floating Top Header Area */}
      {mapMode === "PLACE_SELECTING" || mapMode === "TRANSPORT_DRAWING" ? (
        <div className="absolute top-4 start-4 end-4 sm:end-auto sm:start-6 z-30 flex max-w-xl">
          <MapModeIndicator
            mode={mapMode}
            selectedCoords={selectedCoords}
            stopsCount={drawnStops.length}
            onCancel={handleCancelMode}
            onContinue={handleContinueFromMode}
          />
        </div>
      ) : mapMode === "PLACE_EDITING" || mapMode === "TRANSPORT_EDITING" ? null : (
        <div className="absolute top-4 start-4 end-4 sm:end-auto sm:start-6 z-30 flex flex-col gap-2.5 max-w-2xl pointer-events-none">
          <div className="flex items-center gap-2">
            {/* Smart Exit / Back to Site Button (Hidden in showcase mode) */}
            {!showcaseMode && (
              <Link
                href="/"
                onClick={(e) => {
                  if (
                    typeof window !== "undefined" &&
                    window.history.length > 1 &&
                    document.referrer.includes(window.location.host)
                  ) {
                    e.preventDefault();
                    router.back();
                  }
                }}
                aria-label={siteT("backToSite")}
                title={siteT("backToSite")}
                className="pointer-events-auto flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-card/90 shadow-md backdrop-blur-xl text-foreground hover:bg-accent hover:text-primary transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 active:scale-95"
              >
                <ArrowRight className="size-4.5 rtl:rotate-0 rotate-180 transition-transform" />
              </Link>
            )}

            <div className="flex-1 pointer-events-auto">
              <MapSearch
                places={visiblePlaces}
                onSelectPlace={handleSelectPlaceFromSearch}
                onSelectRoute={handleSelectTransitRoute}
                isLocating={isLocating}
                hasLocation={Boolean(userLocation)}
                onRequestLocation={requestLocation}
                onClearLocation={handleClearLocationClick}
              />
            </div>
            {!showcaseMode && (
              <MapAddMenu
                onSelectAddPlace={handleStartAddPlace}
                onSelectAddTransportLine={handleStartAddTransportLine}
              />
            )}
          </div>

          <MapFilters
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={(id) => {
              onUserInteractionRef.current?.("filter");
              onSelectCategory(id);
            }}
            totalCount={visiblePlaces.length}
          />
        </div>
      )}

      {/* Floating Map Controls Cluster (Bottom End on Mobile, Top End on Desktop) */}
      <div className="absolute bottom-14 end-3 sm:bottom-auto sm:top-4 sm:end-6 z-20 pointer-events-auto">
        <MapControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onRecenter={handleRecenter}
          onToggle3D={handleToggle3D}
          is3D={is3D}
          onFlyToPreset={handleFlyToPreset}
          currentStyle={currentStyle}
          onSelectStyle={handleSelectStyle}
          dropUp
        />
      </div>

      {/* Floating Place Editor Drawer Panel */}
      {mapMode === "PLACE_EDITING" && (
        <>
          {/* Temporary Minimize / Re-select Banner */}
          {isReSelectingCoords ? (
            <div className="absolute top-4 inset-x-0 z-30 flex justify-center pointer-events-none px-4">
              <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-primary/30 bg-background/95 dark:bg-zinc-900/95 px-4 py-2.5 shadow-xl backdrop-blur-xl animate-in fade-in slide-in-from-top-4">
                <div className="flex size-8 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <MapPin className="size-4 animate-bounce" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-foreground">
                    {t("dragPinToAdjustLocation")}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {selectedCoords
                      ? `${selectedCoords[1].toFixed(5)}, ${selectedCoords[0].toFixed(5)}`
                      : ""}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReSelectingCoords(false)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-3.5 text-xs font-bold shadow-xs hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <Check className="size-3.5" />
                  <span>{t("confirmLocationAndReturn")}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="absolute start-3 sm:start-6 top-3 sm:top-4 bottom-3 sm:bottom-4 z-30 flex flex-col pointer-events-none max-w-[calc(100vw-1.5rem)] sm:max-w-xl">
              <MapPlaceEditorPanel
                initialCoords={selectedCoords}
                existingPlace={editingPlace}
                categories={categories}
                onCoordsChange={setSelectedCoords}
                onSave={handleSavePlace}
                onCancel={handleCancelMode}
                onStartReSelectCoords={() => setIsReSelectingCoords(true)}
                fromStudio={isFromStudio}
              />
            </div>
          )}
        </>
      )}

      {/* Floating Transport Line Drawer Panel */}
      {(mapMode === "TRANSPORT_DRAWING" || mapMode === "TRANSPORT_EDITING") && (
        <div className="absolute start-3 sm:start-6 top-3 sm:top-4 bottom-3 sm:bottom-4 z-30 flex flex-col pointer-events-none max-w-[calc(100vw-1.5rem)] sm:max-w-xl">
          <MapTransportDrawerPanel
            stops={drawnStops}
            existingRoute={editingTransportRoute}
            availablePlaces={visiblePlaces}
            onReorderStops={handleReorderDrawnStops}
            onRemoveStop={handleRemoveDrawnStop}
            onAddExistingPlaceAsStop={handleAddExistingPlaceAsStop}
            onUpdateStop={handleUpdateDrawnStop}
            onSelectPlacePreview={handlePreviewPlaceFromTransport}
            onSave={handleSaveTransportRoute}
            onCancel={handleCancelMode}
          />
        </div>
      )}

      {/* Floating Route Inspector Panel */}
      {mapMode === "NORMAL" && selectedTransitRoute && (
        <div className="absolute inset-x-0 bottom-0 sm:inset-x-auto sm:start-6 sm:bottom-auto sm:top-24 z-30 w-full sm:w-auto sm:max-w-md max-h-[calc(100dvh-4.75rem)] sm:max-h-[calc(100dvh-7.5rem)] pointer-events-none">
          <RouteInspectorPanel
            route={selectedTransitRoute}
            onClose={handleClearTransitRoute}
            onFitRoute={handleFitTransitRoute}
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
      {mapMode === "NORMAL" && !selectedTransitRoute && selectedPlace && (
        <div className="absolute inset-x-0 bottom-0 sm:inset-x-auto sm:start-6 sm:bottom-auto sm:top-24 z-30 flex flex-col lg:flex-row items-start gap-3 w-full sm:w-auto max-w-full sm:max-w-[calc(100vw-3rem)] max-h-[calc(100dvh-4.75rem)] sm:max-h-[calc(100dvh-7.5rem)] overflow-y-auto lg:overflow-visible pe-0 sm:pe-0 scrollbar-thin pointer-events-none">
          {isNavigating ? (
            <TransportPanel
              destination={selectedPlace}
              route={routeData}
              currentMode={transportMode}
              onSelectMode={handleSelectTransportMode}
              isLoading={isRouteLoading}
              error={routeError}
              onClose={handleExitRoute}
              onFitRoute={handleFitActiveRoute}
              liveDistanceKm={liveRouteStats?.distanceKm}
              liveDurationMinutes={liveRouteStats?.durationMinutes}
              isArrived={isArrived}
              isRerouting={isRerouting}
              isTrackingUser={isTrackingUser}
              onRecenterUser={handleRecenterOnUser}
            />
          ) : (
            <>
              <SelectedPlacePanel
                place={selectedPlace}
                className={cn(
                  uniqueConnectedRoutes.length > 0 && isRoutesCardOpen && "hidden lg:flex",
                )}
                onClose={() => setSelectedPlace(null)}
                onRequestDirections={handleStartDirections}
                hasRoutes={uniqueConnectedRoutes.length > 0}
                routesCount={uniqueConnectedRoutes.length}
                isRoutesCardOpen={isRoutesCardOpen}
                onToggleRoutes={() => setIsRoutesCardOpen((prev) => !prev)}
                onEditPlace={handleEditPlace}
                onDeletePlace={handleDeletePlace}
                isLocating={isLocating}
              />

              {uniqueConnectedRoutes.length > 0 && isRoutesCardOpen && (
                <AvailableRoutesCard
                  routes={uniqueConnectedRoutes}
                  hubName={selectedPlace.name}
                  onSelectRoute={(r) => handleSelectTransitRoute(r.slug)}
                  onBack={() => setIsRoutesCardOpen(false)}
                  onClose={() => setIsRoutesCardOpen(false)}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* Places Count Badge (Bottom Start on mobile, Bottom End on desktop) */}
      <div className="absolute bottom-4 start-4 sm:start-auto sm:end-6 z-10 rounded-full border border-white/20 dark:border-white/10 bg-background/70 px-3 py-1 text-[11px] font-bold text-foreground backdrop-blur-xl shadow-none pointer-events-none">
        {t("placesCount", { count: visiblePlaces.length })}
      </div>

      {/* Location Permission & GPS Requirement Dialog */}
      <LocationPermissionDialog
        isOpen={showLocationDialog}
        errorCode={activeLocationErrorCode}
        onRetry={handleRetryLocation}
        onClose={() => {
          setShowLocationDialog(false);
          setActiveLocationErrorCode(null);
          setPendingDirectionPlace(null);
        }}
        isRetrying={isLocating}
      />

      {/* Stop Directions Confirmation Dialog (When user closes GPS button or GPS signal is lost) */}
      <StopDirectionsDialog
        isOpen={showStopDirectionsDialog}
        trigger={stopDirectionsTrigger}
        destinationName={selectedPlace?.name || undefined}
        onConfirmStop={handleConfirmStopDirections}
        onKeepDirections={handleKeepDirections}
      />

      {/* Navigation or Transit Route Place Selection Conflict Alert */}
      <ConfirmDialog
        isOpen={Boolean(pendingPlaceForConflict)}
        type="unsaved"
        title={t("stopDirectionsTitle")}
        message={
          selectedTransitRouteSlug
            ? t("exitTransitRouteAndOpenPlacePrompt", {
                placeName: pendingPlaceForConflict?.name || "",
              })
            : t("endDirectionsAndOpenPlacePrompt", {
                placeName: pendingPlaceForConflict?.name || "",
              })
        }
        confirmLabel={t("endAndOpenPlace")}
        cancelLabel={t("keepDirections")}
        onConfirm={handleConfirmSwitchPlace}
        onCancel={handleCancelSwitchPlace}
      />
    </div>
  );
}
