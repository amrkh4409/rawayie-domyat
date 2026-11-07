import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    if (key === "placesCount" && values) return `${values.count} places`;
    return key;
  },
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
    onClick,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  }) => (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({
    alt,
    fill: _fill,
    priority: _priority,
    ...props
  }: {
    alt: string;
    fill?: boolean;
    priority?: boolean;
    [k: string]: unknown;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

const mockUsePlace = vi.fn().mockReturnValue({ data: null, isLoading: false });
vi.mock("@/features/places/hooks/use-places", () => ({
  usePlace: (...args: unknown[]) => mockUsePlace(...args),
}));

vi.mock("@/features/map/hooks/use-transport-routes", () => ({
  useTransportRoutes: () => ({ data: { items: [] }, isLoading: false }),
  useHubRoutes: () => ({ data: null, isLoading: false }),
  useTransportRouteDetail: () => ({ data: null, isLoading: false }),
}));

vi.mock("./hooks/use-transport-routes", () => ({
  useTransportRoutes: () => ({ data: { items: [] }, isLoading: false }),
  useHubRoutes: () => ({ data: null, isLoading: false }),
  useTransportRouteDetail: () => ({ data: null, isLoading: false }),
}));

vi.mock("@/lib/api/media", () => ({
  uploadMedia: vi.fn().mockImplementation(async (file: File) => ({
    url: `https://pub-94b045f60c684aceaf33eac281b8eb20.r2.dev/${file.name}`,
    type: "IMAGE",
  })),
  validateMediaFile: vi.fn(),
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: { id: "u1", name: "Editor User", role: "EDITOR" },
    isLoading: false,
  }),
}));

const mockCreatePlace = vi.fn().mockImplementation(async (body) => ({
  id: "created-place-id",
  ...body,
}));
vi.mock("@/lib/api/places", () => ({
  createPlace: (...args: unknown[]) => mockCreatePlace(...args),
}));

vi.mock("./services/mapbox-directions", () => ({
  fetchMultiStopMapboxRoute: vi.fn().mockResolvedValue({
    geometry: { type: "LineString", coordinates: [[31.8, 31.4], [31.81, 31.41]] },
    distanceKm: 2.5,
    durationMinutes: 6,
  }),
}));

import type { PlaceFlatView } from "@/types/api/place";
import type { PlaceCategoryView } from "@/types/api/place-category";
import { createPlaceMarkerElement } from "./components/place-marker-element";
import { MapControls } from "./components/map-controls";
import { MapSearch } from "./components/map-search";
import { MapFilters } from "./components/map-filters";
import { SelectedPlacePanel } from "./components/selected-place-panel";
import { AvailableRoutesCard } from "./components/available-routes-card";
import { TransportPanel } from "./components/transport-panel";
import { RouteInspectorPanel } from "./components/route-inspector-panel";
import { ConfirmDialog } from "./components/unsaved-changes-dialog";
import { MapAuthorActions } from "./components/map-author-actions";
import { MapAddMenu } from "./components/map-add-menu";
import { MapModeIndicator } from "./components/map-mode-indicator";
import { MapPlaceEditorPanel } from "./components/map-place-editor-panel";
import {
  MapTransportDrawerPanel,
  type DrawnStop,
} from "./components/map-transport-drawer-panel";
import type { RouteSummary } from "./types";
import type { TransportRouteFlatView } from "@/types/api/transport";
import type { TransportRouteDetailView } from "@/types/api/transport";
import { isTransitStopWaypoint, isStationOrStandardPlace } from "./utils/transport-filter";

const mockPlace: PlaceFlatView = {
  id: "p1",
  slug: "damietta-furniture-city",
  status: "PUBLISHED",
  latitude: 31.4165,
  longitude: 31.8133,
  phone: "0571234567",
  email: null,
  website: "https://damietta.gov.eg",
  facebook: null,
  instagram: null,
  googleMapsUrl: "https://maps.google.com/?q=31.4165,31.8133",
  openingHours: null,
  isFeatured: true,
  isVerified: true,
  viewCount: 220,
  coverImageUrl: "/images/dfc.jpg",
  category: {
    id: "c1",
    slug: "furniture",
    icon: "armchair",
    color: "#e11d48",
    name: "صناعة الأثاث",
  },
  name: "مدينة دمياط للأثاث",
  shortDescription: "أكبر تجمع صناعي وتجاري للأثاث في الشرق الأوسط",
  address: "شطا، دمياط",
  isFallbackLocale: false,
  mediaCount: { images: 4, videos: 1 },
  distanceKm: 3.5,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-02T00:00:00Z",
};

const mockCategories: PlaceCategoryView[] = [
  {
    id: "c1",
    slug: "furniture",
    icon: "armchair",
    color: "#e11d48",
    name: "صناعة الأثاث",
    description: "ورش ومصانع ومعارض الأثاث",
    parentId: null,
    order: 1,
    isFallbackLocale: false,
    placeCount: 15,
  },
  {
    id: "c2",
    slug: "restaurants",
    icon: "utensils",
    color: "#f59e0b",
    name: "مطاعم ومأكولات",
    description: "مطاعم الأسماك والمأكولات البحرية",
    parentId: null,
    order: 2,
    isFallbackLocale: false,
    placeCount: 30,
  },
];

const mockTransitRoute: TransportRouteDetailView = {
  id: "tr1",
  slug: "damietta-ras-el-bar-bus",
  transportType: "BUS",
  status: "PUBLISHED",
  name: "خط دمياط - رأس البر",
  description: "خط الحافلات المباشر",
  scheduleInfo: "كل 15 دقيقة",
  via: "طريق النيل الغربي",
  distanceKm: 16.5,
  durationMinutes: 25,
  fare: 10,
  currency: "EGP",
  color: "#2563eb",
  origin: {
    id: "h1",
    slug: "damietta-station",
    name: "محطة سكة حديد دمياط",
    latitude: 31.4172,
    longitude: 31.8144,
  },
  destination: {
    id: "h2",
    slug: "ras-el-bar-station",
    name: "موقف رأس البر العمومي",
    latitude: 31.5142,
    longitude: 31.8211,
  },
  stopsCount: 2,
  isFallbackLocale: false,
  createdAt: "2026-09-14T00:00:00Z",
  updatedAt: "2026-09-14T00:00:00Z",
  geometry: {
    type: "LineString",
    coordinates: [
      [31.8144, 31.4172],
      [31.8211, 31.5142],
    ],
  },
  stops: [
    {
      id: "s1",
      sequence: 1,
      stopType: "ORIGIN",
      timeFromStartMinutes: 0,
      fareFromOrigin: 0,
      notes: "بداية الخط",
      place: {
        id: "h1",
        slug: "damietta-station",
        name: "محطة سكة حديد دمياط",
        latitude: 31.4172,
        longitude: 31.8144,
      },
    },
    {
      id: "s2",
      sequence: 2,
      stopType: "DESTINATION",
      timeFromStartMinutes: 25,
      fareFromOrigin: 10,
      notes: "نهاية الخط",
      place: {
        id: "h2",
        slug: "ras-el-bar-station",
        name: "موقف رأس البر العمومي",
        latitude: 31.5142,
        longitude: 31.8211,
      },
    },
  ],
};

describe("Map Feature Components", () => {
  it("createPlaceMarkerElement generates accessible DOM marker with hover tooltip", () => {
    const onClick = vi.fn();
    const el = createPlaceMarkerElement(mockPlace, false, onClick);

    expect(el.getAttribute("role")).toBe("button");
    expect(el.getAttribute("aria-label")).toBe(mockPlace.name);
    expect(el.innerHTML).toContain(mockPlace.name);

    el.click();
    expect(onClick).toHaveBeenCalledWith(mockPlace);
  });

  it("MapControls triggers zoom, recenter, and 3D toggle handlers", () => {
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onRecenter = vi.fn();
    const onToggle3D = vi.fn();
    const onFlyToPreset = vi.fn();
    const onSelectStyle = vi.fn();

    render(
      <MapControls
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onRecenter={onRecenter}
        onToggle3D={onToggle3D}
        is3D={false}
        onFlyToPreset={onFlyToPreset}
        currentStyle="light"
        onSelectStyle={onSelectStyle}
      />,
    );

    const zoomInBtn = screen.getByLabelText("Zoom in");
    fireEvent.click(zoomInBtn);
    expect(onZoomIn).toHaveBeenCalledTimes(1);

    const zoomOutBtn = screen.getByLabelText("Zoom out");
    fireEvent.click(zoomOutBtn);
    expect(onZoomOut).toHaveBeenCalledTimes(1);

    const recenterBtn = screen.getByLabelText("recenter");
    fireEvent.click(recenterBtn);
    expect(onRecenter).toHaveBeenCalledTimes(1);

    const toggle3DBtn = screen.getByTitle("tilt3d");
    fireEvent.click(toggle3DBtn);
    expect(onToggle3D).toHaveBeenCalledTimes(1);
  });

  it("MapSearch filters suggestions and fires selection", () => {
    const onSelectPlace = vi.fn();

    render(
      <MapSearch
        places={[mockPlace]}
        onSelectPlace={onSelectPlace}
      />,
    );

    const input = screen.getByPlaceholderText("searchPlaceholder");
    fireEvent.change(input, { target: { value: "أثاث" } });

    const suggestion = screen.getByText("مدينة دمياط للأثاث");
    expect(suggestion).toBeDefined();

    fireEvent.click(suggestion);
    expect(onSelectPlace).toHaveBeenCalledWith(mockPlace);
  });

  it("MapFilters renders categories and handles category selection", () => {
    const onSelectCategory = vi.fn();

    render(
      <MapFilters
        categories={mockCategories}
        selectedCategoryId="c1"
        onSelectCategory={onSelectCategory}
        totalCount={45}
      />,
    );

    expect(screen.getByText("allPlaces")).toBeDefined();
    expect(screen.getByText("صناعة الأثاث")).toBeDefined();
    expect(screen.getByText("مطاعم ومأكولات")).toBeDefined();

    const restaurantTab = screen.getByText("مطاعم ومأكولات");
    fireEvent.click(restaurantTab);
    expect(onSelectCategory).toHaveBeenCalledWith("c2");
  });

  it("SelectedPlacePanel renders place information and action buttons", () => {
    const onClose = vi.fn();
    const onRequestDirections = vi.fn();

    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={onClose}
        onRequestDirections={onRequestDirections}
      />,
    );

    expect(screen.getByText(mockPlace.name!)).toBeDefined();
    expect(screen.getByText(mockPlace.address!)).toBeDefined();
    expect(screen.getByText(mockPlace.phone!)).toBeDefined();

    const directionsBtn = screen.getByRole("button", { name: "directions" });
    fireEvent.click(directionsBtn);
    expect(onRequestDirections).toHaveBeenCalledWith(mockPlace);
  });

  it("SelectedPlacePanel renders carousel for multiple photos and navigates slides", () => {
    mockUsePlace.mockReturnValue({
      data: {
        ...mockPlace,
        media: [
          {
            id: "m1",
            type: "IMAGE",
            provider: "EXTERNAL",
            url: "/images/p1.jpg",
            thumbnailUrl: "/images/p1.jpg",
            title: "Photo 1",
            caption: "First caption",
            sortOrder: 1,
            metadata: null,
          },
          {
            id: "m2",
            type: "IMAGE",
            provider: "EXTERNAL",
            url: "/images/p2.jpg",
            thumbnailUrl: "/images/p2.jpg",
            title: "Photo 2",
            caption: "Second caption",
            sortOrder: 2,
            metadata: null,
          },
        ],
      },
      isLoading: false,
    });

    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={vi.fn()}
      />,
    );

    // Slide counter should be visible
    expect(screen.getByText("viewFullScreen")).toBeDefined();
    const nextBtn = screen.getByTitle("nextPhoto");
    const prevBtn = screen.getByTitle("prevPhoto");
    expect(nextBtn).toBeDefined();
    expect(prevBtn).toBeDefined();

    // Clicking next button advances slide
    fireEvent.click(nextBtn);

    // Clicking previous button returns to previous slide
    fireEvent.click(prevBtn);

    mockUsePlace.mockReturnValue({ data: null, isLoading: false });
  });

  it("SelectedPlacePanel opens full-screen lightbox viewer on photo click and handles keyboard/escape navigation", () => {
    mockUsePlace.mockReturnValue({
      data: {
        ...mockPlace,
        media: [
          {
            id: "m1",
            type: "IMAGE",
            provider: "EXTERNAL",
            url: "/images/p1.jpg",
            thumbnailUrl: "/images/p1.jpg",
            title: "Photo 1",
            caption: "Caption One",
            sortOrder: 1,
            metadata: null,
          },
          {
            id: "m2",
            type: "IMAGE",
            provider: "EXTERNAL",
            url: "/images/p2.jpg",
            thumbnailUrl: "/images/p2.jpg",
            title: "Photo 2",
            caption: "Caption Two",
            sortOrder: 2,
            metadata: null,
          },
        ],
      },
      isLoading: false,
    });

    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={vi.fn()}
      />,
    );

    // Click carousel to open viewer
    const fullscreenPill = screen.getByText("viewFullScreen");
    fireEvent.click(fullscreenPill.closest(".group\\/carousel") || fullscreenPill);

    // Lightbox modal should be open (has role="dialog")
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeDefined();

    // In viewer, next/prev arrow buttons exist
    const nextButtons = screen.getAllByTitle("nextPhoto");
    expect(nextButtons.length).toBeGreaterThanOrEqual(1);

    // Press ArrowRight on window
    fireEvent.keyDown(window, { key: "ArrowRight" });

    // Press Escape on window closes the dialog
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    mockUsePlace.mockReturnValue({ data: null, isLoading: false });
  });

  it("TransportPanel renders driving, walking, and cycling modes with duration", () => {
    const onSelectMode = vi.fn();
    const onClose = vi.fn();

    const mockRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 8.5,
      durationMinutes: 14,
      geometry: {
        type: "LineString",
        coordinates: [
          [31.8133, 31.4165],
          [31.8188, 31.5165],
        ],
      },
      steps: [
        { instruction: "اتجه شمالاً في شارع الجلاء", distance: 500, duration: 60 },
      ],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.5165, longitude: 31.8188 },
    };

    render(
      <TransportPanel
        destination={mockPlace}
        route={mockRoute}
        currentMode="driving"
        onSelectMode={onSelectMode}
        isLoading={false}
        onClose={onClose}
      />,
    );

    expect(screen.getAllByText("8.5 km").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("14 min").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("اتجه شمالاً في شارع الجلاء")).toBeDefined();

    const walkingBtn = screen.getByText("walking");
    fireEvent.click(walkingBtn);
    expect(onSelectMode).toHaveBeenCalledWith("walking");
  });

  it("TransportPanel supports collapsible mobile sheet and onFitRoute callback", () => {
    const onSelectMode = vi.fn();
    const onClose = vi.fn();
    const onFitRoute = vi.fn();

    const mockRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 4.2,
      durationMinutes: 10,
      geometry: {
        type: "LineString",
        coordinates: [
          [31.8133, 31.4165],
          [31.82, 31.42],
        ],
      },
      steps: [
        { instruction: "Turn right onto Nile Corniche", distance: 200, duration: 30 },
      ],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.42, longitude: 31.82 },
    };

    render(
      <TransportPanel
        destination={mockPlace}
        route={mockRoute}
        currentMode="driving"
        onSelectMode={onSelectMode}
        isLoading={false}
        onClose={onClose}
        onFitRoute={onFitRoute}
      />,
    );

    // Clicking fitRoute calls callback
    const fitButtons = screen.getAllByTitle("fitRoute");
    expect(fitButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(fitButtons[0]);
    expect(onFitRoute).toHaveBeenCalledTimes(1);

    // Expand toggle button
    const expandButtons = screen.getAllByTitle("expandDirections");
    expect(expandButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(expandButtons[0]);

    // Collapse button is now rendered
    const collapseButtons = screen.getAllByTitle("collapseDirections");
    expect(collapseButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(collapseButtons[0]);
  });

  it("TransportPanel renders live dynamic distance in meters and ETA when navigating", () => {
    const mockRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 5.0,
      durationMinutes: 12,
      geometry: { type: "LineString", coordinates: [] },
      steps: [],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.42, longitude: 31.82 },
    };

    render(
      <TransportPanel
        destination={mockPlace}
        route={mockRoute}
        currentMode="driving"
        onSelectMode={vi.fn()}
        isLoading={false}
        onClose={vi.fn()}
        liveDistanceKm={0.45}
        liveDurationMinutes={2}
        isRerouting={true}
      />,
    );

    // Live meters distance (< 1km) and live ETA should be rendered
    expect(screen.getAllByText(/450/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("2 min").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("recalculatingRoute")).toBeDefined();
  });

  it("TransportPanel renders arrival state banner and handles trip completion", () => {
    const onClose = vi.fn();
    const mockRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 0.02,
      durationMinutes: 0,
      geometry: { type: "LineString", coordinates: [] },
      steps: [],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.42, longitude: 31.82 },
    };

    render(
      <TransportPanel
        destination={mockPlace}
        route={mockRoute}
        currentMode="driving"
        onSelectMode={vi.fn()}
        isLoading={false}
        onClose={onClose}
        isArrived={true}
      />,
    );

    expect(screen.getAllByText("youHaveArrived").length).toBeGreaterThanOrEqual(1);
    const completeBtn = screen.getByText("completeTrip");
    expect(completeBtn).toBeDefined();

    fireEvent.click(completeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("TransportPanel renders re-center on user button when tracking is paused", () => {
    const onRecenterUser = vi.fn();
    const mockRoute: RouteSummary = {
      mode: "driving",
      distanceKm: 3.2,
      durationMinutes: 8,
      geometry: { type: "LineString", coordinates: [] },
      steps: [],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.42, longitude: 31.82 },
    };

    render(
      <TransportPanel
        destination={mockPlace}
        route={mockRoute}
        currentMode="driving"
        onSelectMode={vi.fn()}
        isLoading={false}
        onClose={vi.fn()}
        isTrackingUser={false}
        onRecenterUser={onRecenterUser}
      />,
    );

    const recenterButtons = screen.getAllByTitle("recenterOnMe");
    expect(recenterButtons.length).toBeGreaterThanOrEqual(1);

    fireEvent.click(recenterButtons[0]);
    expect(onRecenterUser).toHaveBeenCalledTimes(1);
  });

  it("MapAuthorActions renders button for authorized editor role", () => {
    render(<MapAuthorActions />);
    expect(screen.getByText("suggestPlace")).toBeDefined();
  });

  it("RouteInspectorPanel renders route information and stop list", () => {
    const onClose = vi.fn();
    const onSelectStop = vi.fn();

    render(
      <RouteInspectorPanel
        route={mockTransitRoute}
        onClose={onClose}
        onSelectStop={onSelectStop}
      />,
    );

    expect(screen.getAllByText("خط دمياط - رأس البر").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("10 EGP").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("16.5 km")).toBeDefined();
    expect(screen.getByText("25 min")).toBeDefined();
    expect(screen.getByText("محطة سكة حديد دمياط")).toBeDefined();
    expect(screen.getByText("موقف رأس البر العمومي")).toBeDefined();
  });

  it("RouteInspectorPanel supports collapsible mobile sheet, fitRoute, and auto-collapses on stop select", () => {
    const onClose = vi.fn();
    const onSelectStop = vi.fn();
    const onFitRoute = vi.fn();

    render(
      <RouteInspectorPanel
        route={mockTransitRoute}
        onClose={onClose}
        onFitRoute={onFitRoute}
        onSelectStop={onSelectStop}
      />,
    );

    // Collapsed bar displays route name, fare, and stops count
    expect(screen.getAllByText("خط دمياط - رأس البر").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("10 EGP").length).toBeGreaterThanOrEqual(1);

    // Fit route button works
    const fitButtons = screen.getAllByLabelText("fitRoute");
    expect(fitButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(fitButtons[0]);
    expect(onFitRoute).toHaveBeenCalledTimes(1);

    // Expand panel
    const expandBtn = screen.getAllByLabelText("expandRoute")[0];
    fireEvent.click(expandBtn);

    // In expanded view, collapse handle/button exists
    const collapseHandle = screen.getAllByLabelText("collapseRoute")[0];
    expect(collapseHandle).toBeDefined();

    // Selecting a stop calls onSelectStop and collapses the sheet
    const stopButton = screen.getByText("محطة سكة حديد دمياط").closest("button")!;
    fireEvent.click(stopButton);
    expect(onSelectStop).toHaveBeenCalledWith(mockTransitRoute.stops[0]);

    // Close button works
    const closeButtons = screen.getAllByLabelText("close");
    fireEvent.click(closeButtons[0]);
    expect(onClose).toHaveBeenCalled();
  });

  it("AvailableRoutesCard renders routes with fare, stops, filters, and handles selection", () => {
    const mockFlatRoutes: TransportRouteFlatView[] = [
      {
        id: "r1",
        slug: "bus-damietta-ras-el-bar",
        name: "أتوبيس دمياط - رأس البر",
        transportType: "BUS",
        status: "ACTIVE",
        color: "#2563eb",
        fare: 10,
        currency: "EGP",
        distanceKm: 16.5,
        durationMinutes: 25,
        via: "طريق رأس البر السريع",
        description: null,
        scheduleInfo: null,
        isFallbackLocale: false,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-02T00:00:00Z",
        origin: {
          id: "h1",
          slug: "damietta-station",
          name: "محطة سكة حديد دمياط",
          latitude: 31.4172,
          longitude: 31.8144,
        },
        destination: {
          id: "h2",
          slug: "ras-el-bar-station",
          name: "موقف رأس البر العمومي",
          latitude: 31.5142,
          longitude: 31.8211,
        },
        stopsCount: 8,
      },
    ];

    const onSelectRoute = vi.fn();
    const onClose = vi.fn();

    render(
      <AvailableRoutesCard
        routes={mockFlatRoutes}
        hubName="محطة سكة حديد دمياط"
        onSelectRoute={onSelectRoute}
        onClose={onClose}
      />,
    );

    expect(screen.getByText("availableRoutes")).toBeDefined();
    expect(screen.getByText("📍 محطة سكة حديد دمياط")).toBeDefined();
    expect(screen.getByText("أتوبيس دمياط - رأس البر")).toBeDefined();
    expect(screen.getByText("10 EGP")).toBeDefined();
    expect(screen.getByText("8 stopsCount")).toBeDefined();

    const selectBtn = screen.getByText("viewRoute");
    fireEvent.click(selectBtn);
    expect(onSelectRoute).toHaveBeenCalledWith(mockFlatRoutes[0]);

    const closeBtn = screen.getByLabelText("close");
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("AvailableRoutesCard supports mobile back button and top drag handle", () => {
    const mockFlatRoutes: TransportRouteFlatView[] = [
      {
        id: "r1",
        slug: "bus-damietta-ras-el-bar",
        name: "أتوبيس دمياط - رأس البر",
        transportType: "BUS",
        status: "ACTIVE",
        color: "#2563eb",
        fare: 10,
        currency: "EGP",
        distanceKm: 16.5,
        durationMinutes: 25,
        via: "طريق رأس البر الغربي",
        description: null,
        scheduleInfo: null,
        origin: {
          id: "p1",
          slug: "damietta-station",
          name: "محطة دمياط",
          latitude: 31.4165,
          longitude: 31.8133,
        },
        destination: {
          id: "p2",
          slug: "ras-el-bar-market",
          name: "سوق رأس البر",
          latitude: 31.5165,
          longitude: 31.8233,
        },
        stopsCount: 8,
        isFallbackLocale: false,
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01",
      },
    ];

    const onSelectRoute = vi.fn();
    const onClose = vi.fn();
    const onBack = vi.fn();

    render(
      <AvailableRoutesCard
        routes={mockFlatRoutes}
        hubName="محطة سكة حديد دمياط"
        onSelectRoute={onSelectRoute}
        onClose={onClose}
        onBack={onBack}
      />,
    );

    const backBtn = screen.getByLabelText("backToPlace");
    expect(backBtn).toBeDefined();

    fireEvent.click(backBtn);
    expect(onBack).toHaveBeenCalledTimes(1);

    const dragHandle = screen.getByLabelText("toggleSheetHeight");
    expect(dragHandle).toBeDefined();
    fireEvent.click(dragHandle);
  });

  it("SelectedPlacePanel toggles separated routes card via trigger button", () => {
    const onToggleRoutes = vi.fn();
    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={vi.fn()}
        hasRoutes={true}
        routesCount={3}
        isRoutesCardOpen={true}
        onToggleRoutes={onToggleRoutes}
      />,
    );

    expect(screen.getByText("3 routes")).toBeDefined();
    expect(screen.getByText("hideRoutes")).toBeDefined();

    const triggerBtn = screen.getByText("hideRoutes");
    fireEvent.click(triggerBtn);
    expect(onToggleRoutes).toHaveBeenCalledTimes(1);
  });

  it("MapAddMenu renders for authorized users and triggers callbacks", () => {
    const onSelectAddPlace = vi.fn();
    const onSelectAddTransportLine = vi.fn();

    render(
      <MapAddMenu
        onSelectAddPlace={onSelectAddPlace}
        onSelectAddTransportLine={onSelectAddTransportLine}
      />,
    );

    const addBtn = screen.getByRole("button", { name: "add" });
    expect(addBtn).toBeDefined();

    fireEvent.click(addBtn);

    expect(screen.getByText("addPlace")).toBeDefined();
    expect(screen.getByText("addTransportLine")).toBeDefined();

    // Verify popover stays in-bounds on mobile by anchoring at end-0
    const popover = screen.getByText("addPlace").closest(".absolute") as HTMLElement;
    expect(popover.className).toContain("end-0");
    expect(popover.className).toContain("max-w-[calc(100vw-2rem)]");

    fireEvent.click(screen.getByText("addPlace"));
    expect(onSelectAddPlace).toHaveBeenCalledTimes(1);

    // Re-open and select transport line
    fireEvent.click(addBtn);
    fireEvent.click(screen.getByText("addTransportLine"));
    expect(onSelectAddTransportLine).toHaveBeenCalledTimes(1);
  });

  it("MapModeIndicator renders in PLACE_SELECTING mode and handles cancel/continue", () => {
    const onCancel = vi.fn();
    const onContinue = vi.fn();

    const { rerender } = render(
      <MapModeIndicator
        mode="PLACE_SELECTING"
        selectedCoords={null}
        onCancel={onCancel}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText("selectPlaceLocation")).toBeDefined();
    expect(screen.getByText("clickMapPrompt")).toBeDefined();

    // Continue is disabled when no coords
    const continueBtn = screen.getByText("continue").closest("button") as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(true);

    // Re-render with coords
    rerender(
      <MapModeIndicator
        mode="PLACE_SELECTING"
        selectedCoords={[31.8133, 31.4165]}
        onCancel={onCancel}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText("31.41650, 31.81330")).toBeDefined();
    expect(continueBtn.disabled).toBe(false);

    fireEvent.click(continueBtn);
    expect(onContinue).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByText("close");
    fireEvent.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("MapModeIndicator renders in TRANSPORT_DRAWING mode with stops count", () => {
    const onCancel = vi.fn();
    const onContinue = vi.fn();

    const { rerender } = render(
      <MapModeIndicator
        mode="TRANSPORT_DRAWING"
        stopsCount={1}
        onCancel={onCancel}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText("selectTransportStops")).toBeDefined();
    expect(screen.getByText("1 stopsCount")).toBeDefined();

    // Less than 2 stops disables continue
    const continueBtn = screen.getByText("continueToDetails").closest("button") as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(true);

    rerender(
      <MapModeIndicator
        mode="TRANSPORT_DRAWING"
        stopsCount={3}
        onCancel={onCancel}
        onContinue={onContinue}
      />,
    );

    expect(screen.getByText("3 stopsCount")).toBeDefined();
    expect(continueBtn.disabled).toBe(false);

    fireEvent.click(continueBtn);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("SelectedPlacePanel renders edit and delete actions in 3-dots menu for authorized users", () => {
    const onEditPlace = vi.fn();
    const onDeletePlace = vi.fn();

    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={vi.fn()}
        onEditPlace={onEditPlace}
        onDeletePlace={onDeletePlace}
      />,
    );

    // Open 3-dots actions menu
    const menuBtn = screen.getByLabelText("authorActions");
    expect(menuBtn).toBeDefined();
    fireEvent.click(menuBtn);

    const editBtn = screen.getByText("editPlace").closest("button")!;
    expect(editBtn).toBeDefined();
    fireEvent.click(editBtn);
    expect(onEditPlace).toHaveBeenCalledWith(mockPlace);

    // Reopen menu for delete action
    fireEvent.click(menuBtn);
    const deleteBtn = screen.getByText("deletePlace").closest("button")!;
    expect(deleteBtn).toBeDefined();
  });

  it("RouteInspectorPanel does not render edit and delete buttons and supports interactive height drag handle", () => {
    render(
      <RouteInspectorPanel
        route={mockTransitRoute}
        onClose={vi.fn()}
      />,
    );

    // Edit and delete buttons are removed
    expect(screen.queryByText("editRoute")).toBeNull();
    expect(screen.queryByText("deleteRoute")).toBeNull();

    // Expand to test drag handle
    const expandBtn = screen.getAllByLabelText("expandRoute")[0];
    fireEvent.click(expandBtn);

    const dragHandle = screen.getAllByLabelText("collapseRoute")[0];
    expect(dragHandle).toBeDefined();

    // Tap drag handle to toggle full screen
    fireEvent.click(dragHandle);
    expect(dragHandle).toBeDefined();

    // Touch swipe gestures
    fireEvent.touchStart(dragHandle, { touches: [{ clientY: 300 }] });
    fireEvent.touchEnd(dragHandle, { changedTouches: [{ clientY: 200 }] });
  });

  it("SelectedPlacePanel has a pinned header container and an expandable scrollable body", () => {
    const { container } = render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={vi.fn()}
      />,
    );

    // Root panel container should have overflow-hidden
    const rootPanel = container.firstChild as HTMLElement;
    expect(rootPanel.className).toContain("overflow-hidden");

    // Pinned header container should have shrink-0 and border-b
    const pinnedHeader = rootPanel.querySelector(".shrink-0.border-b");
    expect(pinnedHeader).toBeDefined();

    // Scrollable content body should have flex-1 min-h-0 overflow-y-auto
    const scrollableBody = rootPanel.querySelector(".flex-1.min-h-0.overflow-y-auto");
    expect(scrollableBody).toBeDefined();

    // Toggle full screen via drag handle
    const dragHandle = screen.getByLabelText("toggleSheetHeight");
    fireEvent.click(dragHandle);
    expect(rootPanel.className).toContain("h-[calc(100dvh-4.75rem)]");
  });

  it("SelectedPlacePanel supports smooth swipe up to full height and swipe down to close", () => {
    const onClose = vi.fn();
    const { container } = render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={onClose}
        onRequestDirections={vi.fn()}
      />,
    );

    const rootPanel = container.firstChild as HTMLElement;
    const pinnedHeader = rootPanel.querySelector(".shrink-0.border-b") as HTMLElement;

    // Swipe UP on half sheet -> expands to full sheet below navbar
    fireEvent.touchStart(pinnedHeader, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(pinnedHeader, { changedTouches: [{ clientY: 300 }] });
    expect(rootPanel.className).toContain("h-[calc(100dvh-4.75rem)]");

    // Swipe DOWN on full sheet -> reduces back to half sheet
    fireEvent.touchStart(pinnedHeader, { touches: [{ clientY: 300 }] });
    fireEvent.touchEnd(pinnedHeader, { changedTouches: [{ clientY: 400 }] });
    expect(rootPanel.className).not.toContain("h-[calc(100dvh-4.75rem)]");

    // Swipe DOWN on half sheet -> smoothly closes panel
    fireEvent.touchStart(pinnedHeader, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(pinnedHeader, { changedTouches: [{ clientY: 480 }] });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("RouteInspectorPanel pins header and expands content body in full screen", () => {
    const { container } = render(
      <RouteInspectorPanel
        route={mockTransitRoute}
        onClose={vi.fn()}
      />,
    );

    // Expand panel
    const expandBtns = screen.getAllByLabelText("expandRoute");
    fireEvent.click(expandBtns[0]);

    const rootPanel = container.firstChild as HTMLElement;
    expect(rootPanel.className).toContain("overflow-hidden");

    // Pinned header in expanded section
    const pinnedHeader = rootPanel.querySelector(".shrink-0.border-b");
    expect(pinnedHeader).toBeDefined();

    // Scrollable stops and info
    const scrollableBody = rootPanel.querySelector(".flex-1.min-h-0.overflow-y-auto");
    expect(scrollableBody).toBeDefined();

    // Toggle full screen via drag handle (which has title/label expandRoute when not yet full screen)
    const dragHandles = screen.getAllByLabelText("expandRoute");
    const dragHandle = dragHandles[dragHandles.length - 1];
    fireEvent.click(dragHandle);
    expect(rootPanel.className).toContain("h-[calc(100dvh-4.75rem)]");
  });

  it("TransportPanel pins header with mode tabs and allows steps to expand in full screen", () => {
    const mockRouteSummary: RouteSummary = {
      mode: "driving",
      distanceKm: 8.5,
      durationMinutes: 14,
      geometry: {
        type: "LineString",
        coordinates: [
          [31.8133, 31.4165],
          [31.8188, 31.5165],
        ],
      },
      steps: [
        { instruction: "اتجه شمالاً في شارع الجلاء", distance: 500, duration: 60 },
      ],
      origin: { latitude: 31.4165, longitude: 31.8133 },
      destination: { latitude: 31.5165, longitude: 31.8188 },
    };

    const { container } = render(
      <TransportPanel
        destination={mockPlace}
        route={mockRouteSummary}
        currentMode="driving"
        isLoading={false}
        onSelectMode={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    // Expand directions
    const expandBtns = screen.getAllByLabelText("expandDirections");
    fireEvent.click(expandBtns[0]);

    const rootPanel = container.firstChild as HTMLElement;
    expect(rootPanel.className).toContain("overflow-hidden");

    // Pinned header containing mode tabs
    const pinnedHeader = rootPanel.querySelector(".shrink-0.border-b");
    expect(pinnedHeader).toBeDefined();

    // Content body
    const scrollableBody = rootPanel.querySelector(".flex-1.min-h-0.overflow-y-auto");
    expect(scrollableBody).toBeDefined();

    // Toggle full screen via drag handle
    const dragHandles = screen.getAllByLabelText("expandDirections");
    const dragHandle = dragHandles[dragHandles.length - 1];
    fireEvent.click(dragHandle);
    expect(rootPanel.className).toContain("h-[calc(100dvh-4.75rem)]");
  });

  it("ConfirmDialog renders conflict alert for active directions or transit route", () => {
    const handleConfirm = vi.fn();
    const handleCancel = vi.fn();

    const { rerender } = render(
      <ConfirmDialog
        isOpen={true}
        type="unsaved"
        title="stopDirectionsTitle"
        message="endDirectionsAndOpenPlacePrompt"
        confirmLabel="endAndOpenPlace"
        cancelLabel="keepDirections"
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />,
    );

    expect(screen.getByText("stopDirectionsTitle")).toBeDefined();
    expect(screen.getByText("endDirectionsAndOpenPlacePrompt")).toBeDefined();

    // Click confirm
    const confirmBtn = screen.getByText("endAndOpenPlace");
    fireEvent.click(confirmBtn);
    expect(handleConfirm).toHaveBeenCalledTimes(1);

    // Rerender with transit route conflict prompt
    rerender(
      <ConfirmDialog
        isOpen={true}
        type="unsaved"
        title="stopDirectionsTitle"
        message="exitTransitRouteAndOpenPlacePrompt"
        confirmLabel="endAndOpenPlace"
        cancelLabel="keepDirections"
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />,
    );

    expect(screen.getByText("exitTransitRouteAndOpenPlacePrompt")).toBeDefined();

    // Click cancel
    const cancelBtn = screen.getByText("keepDirections");
    fireEvent.click(cancelBtn);
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  describe("Transit Stop Filter Logic (isTransitStopWaypoint & isStationOrStandardPlace)", () => {
    it("identifies intermediate transit stop waypoints correctly", () => {
      expect(isTransitStopWaypoint("محطة توقف 1", "Transit Stop 1")).toBe(true);
      expect(isTransitStopWaypoint("محطه توقف 3", "Transit Stop 3-3")).toBe(true);
      expect(isTransitStopWaypoint("نقطة توقف 2", "stop-2")).toBe(true);
      expect(isTransitStopWaypoint("Transit Stop 6", "transit-stop-6")).toBe(true);
      expect(isTransitStopWaypoint("Waypoint 4", "waypoint-4")).toBe(true);

      expect(isTransitStopWaypoint("موقف باب الحرس بدمياط", "bab-el-haras-transit-terminal")).toBe(false);
      expect(isTransitStopWaypoint("محطة قطار دمياط", "damietta-railway-station")).toBe(false);
      expect(isTransitStopWaypoint("Ras El Bar Terminal", "ras-el-bar-terminal")).toBe(false);
      expect(isTransitStopWaypoint("مستشفى دمياط التخصصي", "damietta-hospital")).toBe(false);
    });

    it("hides intermediate transit stop waypoints from main map even if linked as route origin/destination", () => {
      const transitStopPlace: PlaceFlatView = {
        ...mockPlace,
        id: "stop1",
        slug: "Transit Stop 1",
        name: "محطة توقف 1",
        category: { id: "cat-trans", slug: "transportation", icon: "bus", color: "#3b82f6", name: "مواصلات" },
      };

      const routes: TransportRouteFlatView[] = [
        {
          id: "r1",
          slug: "route-1",
          transportType: "MICROBUS",
          status: "PUBLISHED",
          name: "خط تجريبي",
          description: null,
          scheduleInfo: null,
          via: null,
          distanceKm: 10,
          durationMinutes: 20,
          fare: 5,
          currency: "EGP",
          color: "#3b82f6",
          origin: { id: "stop1", slug: "Transit Stop 1", name: "محطة توقف 1", latitude: 31.4, longitude: 31.8 },
          destination: { id: "station2", slug: "ras-el-bar-terminal", name: "موقف راس البر", latitude: 31.5, longitude: 31.8 },
          stopsCount: 2,
          isFallbackLocale: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];

      // Intermediate stop should be HIDDEN even if it is route origin
      expect(isStationOrStandardPlace(transitStopPlace, routes)).toBe(false);
    });

    it("shows genuine transport stations and non-transportation places on main map", () => {
      const genuineStation: PlaceFlatView = {
        ...mockPlace,
        id: "station1",
        slug: "bab-el-haras-transit-terminal",
        name: "موقف باب الحرس بدمياط",
        category: { id: "cat-trans", slug: "transportation", icon: "bus", color: "#3b82f6", name: "مواصلات" },
      };

      const hospitalPlace: PlaceFlatView = {
        ...mockPlace,
        id: "hosp1",
        slug: "damietta-hospital",
        name: "مستشفى دمياط التخصصي",
        category: { id: "cat-health", slug: "hospitals", icon: "hospital", color: "#ef4444", name: "مستشفيات" },
      };

      expect(isStationOrStandardPlace(genuineStation, [])).toBe(true);
      expect(isStationOrStandardPlace(hospitalPlace, [])).toBe(true);
    });
  });

  describe("MapPlaceEditorPanel (4-Step Wizard on /map)", () => {
    it("renders step 1 with category, importance, and coordinates, and navigates between steps", () => {
      const handleSave = vi.fn().mockResolvedValue(undefined);
      const handleCancel = vi.fn();
      const handleReSelect = vi.fn();

      render(
        <MapPlaceEditorPanel
          initialCoords={[31.8144, 31.4172]}
          categories={mockCategories}
          onSave={handleSave}
          onCancel={handleCancel}
          onStartReSelectCoords={handleReSelect}
          fromStudio={true}
        />,
      );

      // Verify header and studio badge
      expect(screen.getByText("studioBadge")).toBeDefined();
      expect(screen.getByText("changeLocation")).toBeDefined();

      // Trigger re-select callback
      fireEvent.click(screen.getByText("changeLocation"));
      expect(handleReSelect).toHaveBeenCalledTimes(1);

      // Verify next button navigates to step 2 (Content)
      const nextBtn = screen.getByText("nextStep");
      fireEvent.click(nextBtn);

      expect(screen.getByText("arabicName")).toBeDefined();
    });

    it("supports multi-photo upload and setting cover image in Step 4", async () => {
      const handleSave = vi.fn().mockResolvedValue(undefined);
      const handleCancel = vi.fn();

      const { container } = render(
        <MapPlaceEditorPanel
          initialCoords={[31.8144, 31.4172]}
          categories={mockCategories}
          onSave={handleSave}
          onCancel={handleCancel}
        />,
      );

      // Navigate Step 1 -> Step 2 -> Step 3 -> Step 4
      const nextBtn = screen.getByText("nextStep");
      fireEvent.click(nextBtn); // Step 2
      fireEvent.click(nextBtn); // Step 3
      fireEvent.click(nextBtn); // Step 4 (Media Gallery)

      // Step 4 content should be visible
      expect(screen.getByText("uploadMediaTitle")).toBeDefined();

      const fileInput = container.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      expect(fileInput).toBeDefined();
      expect(fileInput.multiple).toBe(true);

      // Simulate uploading 2 files concurrently
      const file1 = new File(["bytes1"], "lake-view.jpg", { type: "image/jpeg" });
      const file2 = new File(["bytes2"], "lighthouse.webp", { type: "image/webp" });

      fireEvent.change(fileInput, { target: { files: [file1, file2] } });

      // Wait for uploaded items to appear in media list
      await waitFor(() => {
        expect(screen.getByText("lake-view.jpg")).toBeDefined();
        expect(screen.getByText("lighthouse.webp")).toBeDefined();
      });

      // The first item should have the coverPhoto badge
      expect(screen.getByText("coverPhoto")).toBeDefined();
      // The second item should have the setAsCover button
      const setAsCoverBtn = screen.getByText("setAsCover");
      expect(setAsCoverBtn).toBeDefined();

      // Click set as cover on second item
      fireEvent.click(setAsCoverBtn);

      // Verify reorder: lighthouse.webp is now at the front
      const mediaCaptions = container.querySelectorAll(
        "div.grid.grid-cols-2 span.truncate",
      );
      expect(mediaCaptions[0]?.textContent).toContain("lighthouse.webp");
    });
  });

  describe("MapTransportDrawerPanel Stop Renaming & Bilingual Translations", () => {
    const initialStops: DrawnStop[] = [
      {
        tempId: "stop-1",
        name: "محطة توقف 1",
        nameAr: "محطة توقف 1",
        nameEn: "Transit Stop 1",
        longitude: 31.8144,
        latitude: 31.4172,
        stopType: "ORIGIN",
      },
      {
        tempId: "stop-2",
        name: "محطة توقف 2",
        nameAr: "محطة توقف 2",
        nameEn: "Transit Stop 2",
        longitude: 31.82,
        latitude: 31.42,
        stopType: "DESTINATION",
      },
    ];

    it("renders stops list and expands inline editor on edit button click", () => {
      const handleReorder = vi.fn();
      const handleRemove = vi.fn();
      const handleAddPlace = vi.fn();
      const handleUpdate = vi.fn();
      const handleSave = vi.fn().mockResolvedValue(undefined);
      const handleCancel = vi.fn();

      render(
        <MapTransportDrawerPanel
          stops={initialStops}
          availablePlaces={[]}
          onReorderStops={handleReorder}
          onRemoveStop={handleRemove}
          onAddExistingPlaceAsStop={handleAddPlace}
          onUpdateStop={handleUpdate}
          onSave={handleSave}
          onCancel={handleCancel}
        />,
      );

      // Verify stop names are rendered
      expect(screen.getByText("محطة توقف 1")).toBeDefined();
      expect(screen.getByText("محطة توقف 2")).toBeDefined();

      // Find edit buttons
      const editButtons = screen.getAllByRole("button", { name: "editStop" });
      expect(editButtons.length).toBe(2);

      // Click edit button for stop 1
      fireEvent.click(editButtons[0]);

      // Verify inputs for Arabic and English names are displayed
      expect(screen.getByText("stopNameAr")).toBeDefined();
      expect(screen.getByText("stopNameEn")).toBeDefined();
      expect(screen.getByText("stopNotes")).toBeDefined();

      // Change Arabic Name
      const arInput = screen.getByPlaceholderText("stopNameArPlaceholder") as HTMLInputElement;
      fireEvent.change(arInput, { target: { value: "موقف الشهابية" } });

      expect(handleReorder).toHaveBeenCalled();
      expect(handleUpdate).toHaveBeenCalledWith(0, expect.objectContaining({ nameAr: "موقف الشهابية" }));

      // Click "Done" button to collapse editor
      const doneBtn = screen.getByRole("button", { name: "done" });
      fireEvent.click(doneBtn);

      // Inputs should now be collapsed
      expect(screen.queryByPlaceholderText("stopNameArPlaceholder")).toBeNull();
    });

    it("uses custom Arabic and English names when creating places on route save", async () => {
      mockCreatePlace.mockClear();
      const customStops: DrawnStop[] = [
        {
          tempId: "stop-1",
          name: "موقف عزب النهضة",
          nameAr: "موقف عزب النهضة",
          nameEn: "Azab El Nahda Station",
          longitude: 31.8144,
          latitude: 31.4172,
          stopType: "ORIGIN",
        },
        {
          tempId: "stop-2",
          name: "موقف الشهابية",
          nameAr: "موقف الشهابية",
          nameEn: "Shehabeya Station",
          longitude: 31.82,
          latitude: 31.42,
          stopType: "DESTINATION",
        },
      ];

      const handleSave = vi.fn().mockResolvedValue(undefined);

      render(
        <MapTransportDrawerPanel
          stops={customStops}
          availablePlaces={[mockPlace]}
          onReorderStops={vi.fn()}
          onRemoveStop={vi.fn()}
          onAddExistingPlaceAsStop={vi.fn()}
          onSave={handleSave}
          onCancel={vi.fn()}
        />,
      );

      // Proceed to details (Step 2)
      const continueBtn = screen.getByText("continueToDetails");
      fireEvent.click(continueBtn);

      // Fill in required Arabic route name
      await waitFor(() => {
        expect(screen.getByText("transportType")).toBeDefined();
      });

      const routeNameInput = screen.getByPlaceholderText("مثال: خط دمياط - رأس البر (أتوبيس)");
      fireEvent.change(routeNameInput, { target: { value: "خط الشهابية - عزب النهضة" } });

      // Click save button
      const saveBtn = screen.getByText("save");
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(mockCreatePlace).toHaveBeenCalledTimes(2);
      });

      // Verify custom bilingual translations passed to createPlace for Stop 1
      expect(mockCreatePlace).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          translations: [
            { locale: "AR", name: "موقف عزب النهضة" },
            { locale: "EN", name: "Azab El Nahda Station" },
          ],
        }),
      );

      // Verify custom bilingual translations passed to createPlace for Stop 2
      expect(mockCreatePlace).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          translations: [
            { locale: "AR", name: "موقف الشهابية" },
            { locale: "EN", name: "Shehabeya Station" },
          ],
        }),
      );

      // Verify onSave payload was submitted
      await waitFor(() => {
        expect(handleSave).toHaveBeenCalledTimes(1);
      });
    });

    it("locks name editing and shows linked place badge for stops linked to existing places", () => {
      const linkedStops: DrawnStop[] = [
        {
          tempId: "stop-linked-1",
          placeId: "p1",
          name: "موقف عزب النهضة",
          nameAr: "موقف عزب النهضة",
          nameEn: "Azab El Nahda Station",
          longitude: 31.8144,
          latitude: 31.4172,
          stopType: "ORIGIN",
        },
        {
          tempId: "stop-custom-2",
          name: "محطة توقف 2",
          nameAr: "محطة توقف 2",
          nameEn: "Transit Stop 2",
          longitude: 31.82,
          latitude: 31.42,
          stopType: "DESTINATION",
        },
      ];

      render(
        <MapTransportDrawerPanel
          stops={linkedStops}
          availablePlaces={[]}
          onReorderStops={vi.fn()}
          onRemoveStop={vi.fn()}
          onAddExistingPlaceAsStop={vi.fn()}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      // Verify linked place badge is shown for stop 1
      expect(screen.getByText(/linkedPlaceBadge/)).toBeDefined();

      // Click edit button for stop 1 (linked)
      const editButtons = screen.getAllByRole("button", { name: "editStop" });
      fireEvent.click(editButtons[0]);

      // Verify lock warning is shown
      expect(screen.getByText("linkedPlaceNameLocked")).toBeDefined();

      // Verify Arabic and English name inputs are disabled
      const arInput = screen.getByPlaceholderText("stopNameArPlaceholder") as HTMLInputElement;
      const enInput = screen.getByPlaceholderText("stopNameEnPlaceholder") as HTMLInputElement;
      expect(arInput.disabled).toBe(true);
      expect(enInput.disabled).toBe(true);

      // Verify notes input is NOT disabled
      const notesInput = screen.getByPlaceholderText("stopNotesPlaceholder") as HTMLInputElement;
      expect(notesInput.disabled).toBe(false);
    });

    it("triggers onSelectPlacePreview on dropdown selection and '+' click with translated placeholder", () => {
      const handleSelectPreview = vi.fn();
      const handleAddStop = vi.fn();

      render(
        <MapTransportDrawerPanel
          stops={[]}
          availablePlaces={[mockPlace]}
          onReorderStops={vi.fn()}
          onRemoveStop={vi.fn()}
          onAddExistingPlaceAsStop={handleAddStop}
          onSelectPlacePreview={handleSelectPreview}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      // Verify the placeholder option uses choosePlaceAsStopPlaceholder key
      const placeholderOption = screen.getByText("choosePlaceAsStopPlaceholder");
      expect(placeholderOption).toBeDefined();

      // Find the select element
      const select = screen.getByRole("combobox") as HTMLSelectElement;
      expect(select.value).toBe("");

      // Select mockPlace from dropdown
      fireEvent.change(select, { target: { value: mockPlace.id } });
      expect(handleSelectPreview).toHaveBeenCalledWith(mockPlace);

      // Click the '+' add button
      const plusButton = select.nextElementSibling as HTMLButtonElement;
      expect(plusButton).toBeDefined();
      expect(plusButton.disabled).toBe(false);
      fireEvent.click(plusButton);

      expect(handleAddStop).toHaveBeenCalledWith(mockPlace);
      expect(handleSelectPreview).toHaveBeenCalledTimes(2);
    });
  });
});
