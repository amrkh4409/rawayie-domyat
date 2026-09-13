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
    onClick?: (e: any) => void;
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

import { PlaceCard } from "./place-card";
import { PlaceFilterBar } from "./place-filter-bar";
import { PlaceSearchBar } from "./place-search-bar";
import { PlacePreviewCard } from "./place-preview-card";
import type { PlaceFlatView } from "@/types/api/place";
import type { PlaceCategoryView } from "@/types/api/place-category";

const mockPlace: PlaceFlatView = {
  id: "p1",
  slug: "al-bahr-mosque",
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
  viewCount: 150,
  coverImageUrl: "/images/al-bahr.jpg",
  category: {
    id: "c1",
    slug: "landmarks",
    icon: "landmark",
    color: "#0284C7",
    name: "معالم سياحية",
  },
  name: "جامع البحر",
  shortDescription: "أحد أقدم وأشهر مساجد دمياط التاريخية",
  address: "شارع كورنيش النيل، دمياط",
  isFallbackLocale: false,
  mediaCount: {
    images: 3,
    videos: 1,
  },
  distanceKm: 1.2,
  createdAt: "2026-09-01T10:00:00Z",
  updatedAt: "2026-09-01T10:00:00Z",
};

const mockCategories: PlaceCategoryView[] = [
  {
    id: "c1",
    slug: "landmarks",
    icon: "landmark",
    color: "#0284C7",
    sortOrder: 1,
    name: "معالم سياحية",
    description: "أبرز معالم دمياط التاريخية",
    placeCount: 4,
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-09-01T10:00:00Z",
  },
  {
    id: "c2",
    slug: "furniture",
    icon: "armchair",
    color: "#D97706",
    sortOrder: 2,
    name: "أثاث ومعارض",
    description: "معارض الأثاث",
    placeCount: 8,
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-09-01T10:00:00Z",
  },
];

describe("PlaceCard", () => {
  it("renders place name, category badge, address and distance", () => {
    render(<PlaceCard place={mockPlace} />);

    expect(screen.getByText("جامع البحر")).toBeTruthy();
    expect(screen.getByText("معالم سياحية")).toBeTruthy();
    expect(screen.getByText("شارع كورنيش النيل، دمياط")).toBeTruthy();
    expect(screen.getByText(/1.2/)).toBeTruthy();
  });

  it("calls onSelect when clicked", () => {
    const handleSelect = vi.fn();
    render(<PlaceCard place={mockPlace} onSelect={handleSelect} />);

    fireEvent.click(screen.getByRole("article"));
    expect(handleSelect).toHaveBeenCalledWith(mockPlace);
  });
});

describe("PlaceFilterBar", () => {
  it("renders all categories and total counter", () => {
    render(
      <PlaceFilterBar
        categories={mockCategories}
        selectedCategorySlug={undefined}
        onSelectCategory={vi.fn()}
      />,
    );

    expect(screen.getByText("allCategories")).toBeTruthy();
    expect(screen.getByText("معالم سياحية")).toBeTruthy();
    expect(screen.getByText("أثاث ومعارض")).toBeTruthy();
  });

  it("triggers category toggle on click", () => {
    const handleSelect = vi.fn();
    render(
      <PlaceFilterBar
        categories={mockCategories}
        selectedCategorySlug="landmarks"
        onSelectCategory={handleSelect}
      />,
    );

    // Clicking already selected category unselects it (calls with undefined)
    const landmarksBtn = screen.getByText("معالم سياحية").closest("button");
    if (landmarksBtn) fireEvent.click(landmarksBtn);
    expect(handleSelect).toHaveBeenCalledWith(undefined);

    // Clicking unselected category selects it
    const furnitureBtn = screen.getByText("أثاث ومعارض").closest("button");
    if (furnitureBtn) fireEvent.click(furnitureBtn);
    expect(handleSelect).toHaveBeenCalledWith("furniture");
  });
});

describe("PlaceSearchBar", () => {
  it("renders input with search query and handles clear", () => {
    const handleSearch = vi.fn();
    render(
      <PlaceSearchBar
        searchQuery="جامع"
        onSearchChange={handleSearch}
      />,
    );

    expect(screen.getByDisplayValue("جامع")).toBeTruthy();

    const clearBtn = screen.getByLabelText("clearSearch");
    fireEvent.click(clearBtn);
    expect(handleSearch).toHaveBeenCalledWith("");
  });

  it("triggers location request when near me clicked", () => {
    const handleLocate = vi.fn();
    render(
      <PlaceSearchBar
        searchQuery=""
        onSearchChange={vi.fn()}
        onRequestLocation={handleLocate}
      />,
    );

    const locateBtn = screen.getByTitle("nearMe");
    fireEvent.click(locateBtn);
    expect(handleLocate).toHaveBeenCalled();
  });
});

describe("PlacePreviewCard", () => {
  it("renders place details and calls onClose", () => {
    const handleClose = vi.fn();
    render(<PlacePreviewCard place={mockPlace} onClose={handleClose} />);

    expect(screen.getByText("جامع البحر")).toBeTruthy();
    expect(screen.getByText("viewDetails")).toBeTruthy();
    expect(screen.getByText("directions")).toBeTruthy();

    const closeBtn = screen.getByLabelText("closeCard");
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalled();
  });
});
