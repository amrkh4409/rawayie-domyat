import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/media", () => ({
  getMedia: vi.fn(),
}));

import { getMedia } from "@/lib/api/media";
import type { Mock } from "vitest";
import { MediaStatusWidget } from "./media-status-widget";

function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("MediaStatusWidget", () => {
  it("renders specifications and empty state when no media items exist", async () => {
    (getMedia as Mock).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 3,
      totalPages: 1,
    });

    renderWithQueryClient(<MediaStatusWidget />);

    expect(screen.getByText("mediaWidget.title")).toBeTruthy();
    expect(screen.getByText("mediaWidget.supportedFormats")).toBeTruthy();
    expect(screen.getByText("WebP, PNG, JPEG")).toBeTruthy();
    expect(screen.getByText("mediaWidget.maxFileSizeLabel")).toBeTruthy();
    expect(screen.getByText("mediaWidget.maxFileSizeValue")).toBeTruthy();
    expect(screen.getByText("mediaWidget.autoProcessing")).toBeTruthy();
    expect(screen.getByText("mediaWidget.uploadAction")).toBeTruthy();
  });

  it("renders media thumbnails when media items exist", async () => {
    (getMedia as Mock).mockResolvedValue({
      items: [
        {
          id: "m1",
          url: "https://example.com/img1.webp",
          mimetype: "image/webp",
          size: 102400,
          width: 800,
          height: 600,
          alt: "صورة تجريبية 1",
          uploadedByName: "أحمد",
          createdAt: "2026-09-01T10:00:00Z",
        },
      ],
      total: 1,
      page: 1,
      limit: 3,
      totalPages: 1,
    });

    renderWithQueryClient(<MediaStatusWidget />);

    expect(await screen.findByAltText("صورة تجريبية 1")).toBeTruthy();
    expect(screen.getByText("mediaWidget.assetsCount")).toBeTruthy();
  });
});
