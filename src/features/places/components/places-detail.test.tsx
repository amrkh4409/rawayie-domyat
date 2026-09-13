import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    if (key === "views" && values) return `${values.count} views`;
    if (key === "days.friday") return "Friday";
    if (key === "days.monday") return "Monday";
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
}));

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

import { PlaceOpeningHours } from "./place-opening-hours";
import { PlaceContactCard } from "./place-contact-card";
import { PlaceMediaGallery } from "./place-media-gallery";
import { PlaceDetailHero } from "./place-detail-hero";
import type { PlaceDetailView, PlaceMediaView } from "@/types/api/place";

const mockPlaceDetail: PlaceDetailView = {
  id: "p1",
  slug: "ras-el-bar-lighthouse",
  status: "PUBLISHED",
  latitude: 31.5152,
  longitude: 31.8364,
  phone: "0572520000",
  email: "info@raselbar.gov.eg",
  website: "https://damietta.gov.eg",
  facebook: "https://facebook.com/raselbar",
  instagram: null,
  googleMapsUrl: "https://maps.google.com/?q=31.5152,31.8364",
  openingHours: {
    friday: { open: "00:00", close: "23:59", closed: false },
    monday: { open: "08:00", close: "22:00", closed: false },
  },
  isFeatured: true,
  isVerified: true,
  viewCount: 420,
  coverImageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
  category: {
    id: "c1",
    slug: "tourism",
    icon: "landmark",
    color: "#0284C7",
    name: "معالم وسياحة",
  },
  name: "منارة رأس البر",
  shortDescription: "نقطة التقاء نهر النيل بالبحر الأبيض المتوسط",
  description: "تقع منارة رأس البر في أقصى نقطة شمالية بمحافظة دمياط.",
  extraInfo: { historicalEra: "Modern" },
  address: "ممشى اللسان السياحي، رأس البر",
  isFallbackLocale: false,
  mediaCount: {
    images: 1,
    videos: 1,
  },
  media: [
    {
      id: "m1",
      type: "IMAGE",
      provider: "EXTERNAL",
      url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
      thumbnailUrl: null,
      title: "صورة المنارة نهاراً",
      caption: "إطلالة ساحرة على اللسان",
      sortOrder: 1,
      metadata: null,
    },
    {
      id: "m2",
      type: "VIDEO",
      provider: "YOUTUBE",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      thumbnailUrl: null,
      title: "جولة مرئية في رأس البر",
      caption: "فيديو وثائقي للمنارة",
      sortOrder: 2,
      metadata: null,
    },
  ],
  createdAt: "2026-09-01T10:00:00Z",
  updatedAt: "2026-09-01T10:00:00Z",
};

describe("PlaceOpeningHours", () => {
  it("renders status and schedule correctly", () => {
    render(<PlaceOpeningHours openingHours={mockPlaceDetail.openingHours} />);

    expect(screen.getByText("hours")).toBeTruthy();
    expect(screen.getByText("08:00 - 22:00")).toBeTruthy();
  });

  it("renders null if openingHours is empty or null", () => {
    const { container } = render(<PlaceOpeningHours openingHours={null} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("PlaceContactCard", () => {
  it("renders address, phone, website, and directions button", () => {
    render(<PlaceContactCard place={mockPlaceDetail} />);

    expect(screen.getByText("ممشى اللسان السياحي، رأس البر")).toBeTruthy();
    expect(screen.getByText("0572520000")).toBeTruthy();
    expect(screen.getByText("damietta.gov.eg")).toBeTruthy();
    expect(screen.getByText("directions")).toBeTruthy();
  });
});

describe("PlaceDetailHero", () => {
  it("renders place name, category badge, and view count", () => {
    render(<PlaceDetailHero place={mockPlaceDetail} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("منارة رأس البر");
    expect(screen.getAllByText("معالم وسياحة").length).toBeGreaterThan(0);
    expect(screen.getByText("420 views")).toBeTruthy();
  });
});

describe("PlaceMediaGallery", () => {
  it("renders media items and opens modal on click", () => {
    render(
      <PlaceMediaGallery
        media={mockPlaceDetail.media}
        placeName={mockPlaceDetail.name!}
      />,
    );

    expect(screen.getByText("صورة")).toBeTruthy();
    expect(screen.getByText("فيديو")).toBeTruthy();

    const mediaCard = screen.getByText("صورة").closest("div");
    if (mediaCard) fireEvent.click(mediaCard);

    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});



