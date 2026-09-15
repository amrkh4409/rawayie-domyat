import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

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
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

vi.mock("@/features/places/hooks/use-places", () => ({
  usePlace: () => ({ data: null, isLoading: false }),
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

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: { id: "u1", name: "Editor User", role: "EDITOR" },
    isLoading: false,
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
import { MapAuthorActions } from "./components/map-author-actions";
import type { RouteSummary } from "./types";
import type { TransportRouteFlatView } from "@/types/api/transport";
import type { TransportRouteDetailView } from "@/types/api/transport";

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

    expect(screen.getByText("8.5 km")).toBeDefined();
    expect(screen.getByText("14 min")).toBeDefined();
    expect(screen.getByText("اتجه شمالاً في شارع الجلاء")).toBeDefined();

    const walkingBtn = screen.getByText("walking");
    fireEvent.click(walkingBtn);
    expect(onSelectMode).toHaveBeenCalledWith("walking");
  });

  it("MapAuthorActions renders button for authorized editor role", () => {
    render(<MapAuthorActions />);
    expect(screen.getByText("suggestPlace")).toBeDefined();
  });

  it("RouteInspectorPanel renders route information and stop list", () => {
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

    const onClose = vi.fn();
    const onSelectStop = vi.fn();

    render(
      <RouteInspectorPanel
        route={mockTransitRoute}
        onClose={onClose}
        onSelectStop={onSelectStop}
      />,
    );

    expect(screen.getByText("خط دمياط - رأس البر")).toBeDefined();
    expect(screen.getAllByText("10 EGP").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("16.5 km")).toBeDefined();
    expect(screen.getByText("25 min")).toBeDefined();
    expect(screen.getByText("محطة سكة حديد دمياط")).toBeDefined();
    expect(screen.getByText("موقف رأس البر العمومي")).toBeDefined();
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
});

