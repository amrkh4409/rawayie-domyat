import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HeroSection } from "./hero-section";

let mockIsDesktop = false;
let mockPrefersReducedMotion = false;

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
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

vi.mock("@/components/Plasma", () => ({
  default: () => <div data-testid="mock-plasma-canvas">Plasma WebGL</div>,
}));

vi.mock("@/hooks/use-media-query", () => ({
  useIsDesktop: () => mockIsDesktop,
}));

vi.mock("@/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => mockPrefersReducedMotion,
}));

describe("HeroSection background responsiveness & performance", () => {
  beforeEach(() => {
    mockIsDesktop = false;
    mockPrefersReducedMotion = false;
    vi.clearAllMocks();
  });

  it("renders static light gradient on mobile and does not mount Plasma WebGL", () => {
    mockIsDesktop = false;
    render(<HeroSection />);

    // Mobile static light background is present
    const mobileBg = screen.getByTestId("hero-mobile-light-bg");
    expect(mobileBg).not.toBeNull();
    expect(mobileBg.className).toContain("md:hidden");

    // Live plasma background is completely unmounted for 0ms CPU/GPU cost
    expect(screen.queryByTestId("hero-desktop-plasma-bg")).toBeNull();
    expect(screen.queryByTestId("mock-plasma-canvas")).toBeNull();
  });

  it("mounts Plasma WebGL on desktop viewports", () => {
    mockIsDesktop = true;
    render(<HeroSection />);

    // Desktop plasma wrapper and component are rendered
    const desktopBg = screen.getByTestId("hero-desktop-plasma-bg");
    expect(desktopBg).not.toBeNull();
    expect(desktopBg.className).toContain("hidden md:block");
    expect(screen.getByTestId("mock-plasma-canvas")).not.toBeNull();
  });

  it("does not mount Plasma WebGL if user prefers reduced motion on desktop", () => {
    mockIsDesktop = true;
    mockPrefersReducedMotion = true;
    render(<HeroSection />);

    expect(screen.queryByTestId("hero-desktop-plasma-bg")).toBeNull();
    expect(screen.queryByTestId("mock-plasma-canvas")).toBeNull();
  });
});
