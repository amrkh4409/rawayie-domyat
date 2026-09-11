import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CookieConsent, COOKIE_STORAGE_KEY } from "./cookie-consent";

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

vi.mock("@/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => true, // bypass GSAP timers for fast test runs
}));

describe("CookieConsent", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders the consent banner when no consent is stored in localStorage", async () => {
    render(<CookieConsent />);

    expect(await screen.findByText("title")).not.toBeNull();
    expect(screen.getByText("acceptAll")).not.toBeNull();
    expect(screen.getByText("rejectOptional")).not.toBeNull();
    expect(screen.getByText("customize")).not.toBeNull();
  });

  it("does not render the banner when consent is already saved in localStorage", () => {
    localStorage.setItem(
      COOKIE_STORAGE_KEY,
      JSON.stringify({
        essential: true,
        analytics: true,
        preferences: true,
        timestamp: new Date().toISOString(),
      })
    );

    render(<CookieConsent />);
    expect(screen.queryByText("acceptAll")).toBeNull();
  });

  it("stores full consent in localStorage when 'acceptAll' is clicked", async () => {
    const mockGtag = vi.fn();
    (window as unknown as { gtag: typeof mockGtag }).gtag = mockGtag;

    render(<CookieConsent />);
    const acceptBtn = await screen.findByText("acceptAll");

    fireEvent.click(acceptBtn);

    await waitFor(() => {
      const stored = localStorage.getItem(COOKIE_STORAGE_KEY);
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.essential).toBe(true);
      expect(parsed.analytics).toBe(true);
      expect(parsed.preferences).toBe(true);
    });

    expect(mockGtag).toHaveBeenCalledWith("consent", "update", {
      analytics_storage: "granted",
    });
  });

  it("stores essential-only consent when 'rejectOptional' is clicked", async () => {
    const mockGtag = vi.fn();
    (window as unknown as { gtag: typeof mockGtag }).gtag = mockGtag;

    render(<CookieConsent />);
    const rejectBtn = await screen.findByText("rejectOptional");

    fireEvent.click(rejectBtn);

    await waitFor(() => {
      const stored = localStorage.getItem(COOKIE_STORAGE_KEY);
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.essential).toBe(true);
      expect(parsed.analytics).toBe(false);
      expect(parsed.preferences).toBe(false);
    });

    expect(mockGtag).toHaveBeenCalledWith("consent", "update", {
      analytics_storage: "denied",
    });
  });

  it("opens the customize dialog when 'customize' is clicked and allows saving preferences", async () => {
    render(<CookieConsent />);
    const customizeBtn = await screen.findByText("customize");

    fireEvent.click(customizeBtn);

    expect(await screen.findByText("dialog.title")).not.toBeNull();
    expect(screen.getByText("dialog.essential.title")).not.toBeNull();

    const saveBtn = screen.getByText("dialog.save");
    fireEvent.click(saveBtn);

    await waitFor(() => {
      const stored = localStorage.getItem(COOKIE_STORAGE_KEY);
      expect(stored).not.toBeNull();
    });
  });

  it("opens the dialog when 'open-cookie-settings' event is dispatched on window", async () => {
    localStorage.setItem(
      COOKIE_STORAGE_KEY,
      JSON.stringify({
        essential: true,
        analytics: true,
        preferences: true,
        timestamp: new Date().toISOString(),
      })
    );

    render(<CookieConsent />);

    // Banner is not visible initially
    expect(screen.queryByText("acceptAll")).toBeNull();

    // Trigger global event
    act(() => {
      window.dispatchEvent(new CustomEvent("open-cookie-settings"));
    });

    expect(await screen.findByText("dialog.title")).not.toBeNull();
  });
});
