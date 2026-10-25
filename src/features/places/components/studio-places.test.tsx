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
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/studio/places",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/studio/places",
  useSearchParams: () => new URLSearchParams(),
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
      name: "معالم سياحية",
    },
    name: "فنار رأس البر",
    shortDescription: "منارة ساحلية",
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
    shortDescription: "مركز طبي",
    address: "دمياط",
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
    name: "معالم سياحية",
    description: "أماكن سياحية",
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
    description: "مرافق صحية",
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

    expect(screen.getAllByText("فنار رأس البر").length).toBeGreaterThan(0);
    expect(screen.getAllByText("مستشفى دمياط التخصصي").length).toBeGreaterThan(0);

    const searchInput = screen.getByPlaceholderText("searchPlaceholder");
    fireEvent.change(searchInput, { target: { value: "فنار" } });

    expect(screen.getAllByText("فنار رأس البر").length).toBeGreaterThan(0);
    expect(screen.queryByText("مستشفى دمياط التخصصي")).toBeNull();
  });

  it("filters places by status pills", () => {
    render(
      <StudioPlacesManager
        initialPlaces={mockPlaces}
        categories={mockCategories}
      />,
    );

    const draftBtn = screen.getAllByText("statusDraft")[0].closest("button");
    if (draftBtn) fireEvent.click(draftBtn);

    expect(screen.queryByText("فنار رأس البر")).toBeNull();
    expect(screen.getAllByText("مستشفى دمياط التخصصي").length).toBeGreaterThan(0);
  });

  it("filters places when initialCategory is provided as a slug", () => {
    render(
      <StudioPlacesManager
        initialPlaces={mockPlaces}
        categories={mockCategories}
        initialCategory="tourism"
      />,
    );

    expect(screen.getAllByText("فنار رأس البر").length).toBeGreaterThan(0);
    expect(screen.queryByText("مستشفى دمياط التخصصي")).toBeNull();
  });
});

describe("StudioPlaceCategoriesManager", () => {
  it("renders category listing table and opens create dialog", () => {
    render(
      <StudioPlaceCategoriesManager
        initialCategories={mockCategories}
      />,
    );

    expect(screen.getAllByText("معالم سياحية").length).toBeGreaterThan(0);
    expect(screen.getAllByText("مستشفيات").length).toBeGreaterThan(0);

    const createBtn = screen.getByText("newCategory");
    fireEvent.click(createBtn);

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("name")).toBeTruthy();
  });
});

describe("PlaceEditorForm", () => {
  it("renders multi-step form fields and handles submit", async () => {
    const handleSubmit = vi.fn();
    render(
      <PlaceEditorForm
        categories={mockCategories}
        onSubmit={handleSubmit}
      />,
    );

    // Step 1: Location picker is shown first
    expect(screen.getByTestId("location-picker")).toBeTruthy();
    expect(screen.getAllByText("save").length).toBeGreaterThan(0);

    // Navigate to Step 3 (Content) to fill the required Arabic name
    const step3Tab = screen.getByText("stepContent").closest("button");
    if (step3Tab) fireEvent.click(step3Tab);

    const nameInput = screen.getByPlaceholderText(
      "مثال: فنار رأس البر، جامع البحر، بحيرة المنزلة",
    );
    fireEvent.change(nameInput, { target: { value: "جامع عمرو بن العاص" } });

    // Submit form
    const saveBtn = screen.getAllByText("save")[0].closest("button");
    if (saveBtn) fireEvent.click(saveBtn);

    expect(handleSubmit).toHaveBeenCalled();
  });
});

