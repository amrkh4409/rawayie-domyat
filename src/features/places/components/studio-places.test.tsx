import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    if (key === "totalPlaces" && values) return `Total: ${values.count}`;
    return key;
  },
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

vi.mock("./place-location-picker", () => ({
  PlaceLocationPicker: () => <div data-testid="location-picker">LocationPicker</div>,
}));

import { StudioPlacesManager } from "./studio-places-manager";
import { StudioPlaceCategoriesManager } from "./studio-place-categories-manager";
import { PlaceEditorForm } from "./place-editor-form";
import type { PlaceFlatView } from "@/types/api/place";
import type { PlaceCategoryView } from "@/types/api/place-category";

const mockPlaces: PlaceFlatView[] = [
  {
    id: "p1",
    slug: "ras-el-bar-lighthouse",
    status: "PUBLISHED",
    latitude: 31.5152,
    longitude: 31.8364,
    phone: "0572520000",
    email: null,
    website: null,
    facebook: null,
    instagram: null,
    googleMapsUrl: null,
    openingHours: null,
    isFeatured: true,
    isVerified: true,
    viewCount: 100,
    coverImageUrl: null,
    category: {
      id: "c1",
      slug: "tourism",
      icon: "landmark",
      color: "#0284C7",
      name: "معالم وسياحة",
    },
    name: "منارة رأس البر",
    shortDescription: "نقطة اللسان",
    address: "رأس البر",
    isFallbackLocale: false,
    mediaCount: { images: 1, videos: 0 },
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-09-01T10:00:00Z",
  },
  {
    id: "p2",
    slug: "damietta-hospital",
    status: "DRAFT",
    latitude: 31.418,
    longitude: 31.808,
    phone: null,
    email: null,
    website: null,
    facebook: null,
    instagram: null,
    googleMapsUrl: null,
    openingHours: null,
    isFeatured: false,
    isVerified: true,
    viewCount: 20,
    coverImageUrl: null,
    category: {
      id: "c2",
      slug: "hospitals",
      icon: "hospital",
      color: "#E11D48",
      name: "مستشفيات",
    },
    name: "مستشفى دمياط التخصصي",
    shortDescription: "صرح طبي",
    address: "الأعصر",
    isFallbackLocale: false,
    mediaCount: { images: 0, videos: 0 },
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-09-01T10:00:00Z",
  },
];

const mockCategories: PlaceCategoryView[] = [
  {
    id: "c1",
    slug: "tourism",
    icon: "landmark",
    color: "#0284C7",
    parentId: null,
    order: 1,
    name: "معالم وسياحة",
    description: "أبرز المعالم",
    isFallbackLocale: false,
    placeCount: 4,
  },
  {
    id: "c2",
    slug: "hospitals",
    icon: "hospital",
    color: "#E11D48",
    parentId: null,
    order: 2,
    name: "مستشفيات",
    description: "المراكز الطبية",
    isFallbackLocale: false,
    placeCount: 2,
  },
];

describe("StudioPlacesManager", () => {
  it("renders places table and filters by search query", () => {
    render(
      <StudioPlacesManager
        initialPlaces={mockPlaces}
        categories={mockCategories}
      />,
    );

    expect(screen.getByText("منارة رأس البر")).toBeTruthy();
    expect(screen.getByText("مستشفى دمياط التخصصي")).toBeTruthy();

    const searchInput = screen.getByPlaceholderText("searchPlaceholder");
    fireEvent.change(searchInput, { target: { value: "منارة" } });

    expect(screen.getByText("منارة رأس البر")).toBeTruthy();
    expect(screen.queryByText("مستشفى دمياط التخصصي")).toBeNull();
  });

  it("filters places by status dropdown", () => {
    render(
      <StudioPlacesManager
        initialPlaces={mockPlaces}
        categories={mockCategories}
      />,
    );

    const statusSelect = screen.getByDisplayValue("allStatuses");
    fireEvent.change(statusSelect, { target: { value: "DRAFT" } });

    expect(screen.queryByText("منارة رأس البر")).toBeNull();
    expect(screen.getByText("مستشفى دمياط التخصصي")).toBeTruthy();
  });
});

describe("StudioPlaceCategoriesManager", () => {
  it("renders category listing table and opens create dialog", () => {
    render(
      <StudioPlaceCategoriesManager
        initialCategories={mockCategories}
      />,
    );

    expect(screen.getByText("معالم وسياحة")).toBeTruthy();
    expect(screen.getByText("مستشفيات")).toBeTruthy();

    const createBtn = screen.getByText("newCategory");
    fireEvent.click(createBtn);

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("حفظ القسم")).toBeTruthy();
  });
});

describe("PlaceEditorForm", () => {
  it("renders form fields and handles submit", async () => {
    const handleSubmit = vi.fn();
    render(
      <PlaceEditorForm
        categories={mockCategories}
        onSubmit={handleSubmit}
      />,
    );

    expect(screen.getByTestId("location-picker")).toBeTruthy();
    expect(screen.getByText("save")).toBeTruthy();

    const nameInput = screen.getByPlaceholderText("مثال: جامع عمرو بن العاص، منارة رأس البر");
    fireEvent.change(nameInput, { target: { value: "حديقة الخالدين" } });

    const submitBtn = screen.getByText("save").closest("button");
    if (submitBtn) fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalled();
  });
});
