import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, act } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { LocationPermissionDialog } from "./components/location-permission-dialog";
import { StopDirectionsDialog } from "./components/stop-directions-dialog";
import { useUserLocation } from "@/features/places/hooks/use-user-location";
import { SelectedPlacePanel } from "./components/selected-place-panel";
import type { PlaceFlatView } from "@/types/api/place";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    const translations: Record<string, string> = {
      locationRequiredTitle: "Location & GPS Required",
      gpsRequired: "GPS Required",
      locationPermissionDenied: "Location permission was denied. Please allow location access in your browser or site settings to get directions.",
      locationPermissionDeniedTip: "Tip: Tap the lock icon in your browser address bar to allow location permissions.",
      locationGpsDisabled: "GPS or location service appears to be turned off. Please enable GPS on your device to calculate your route.",
      locationGpsDisabledTip: "Tip: Turn on Location in your device quick settings or system settings.",
      locationUnavailable: "Unable to determine your current location. Please verify your connection and GPS.",
      tryAgain: "Try Again",
      calculatingRoute: "Calculating route...",
      close: "Close",
      directions: "Directions",
      locating: "Locating...",
      viewDetails: "View Details",
      openInGoogleMaps: "Open in Google Maps",
      stopDirectionsTitle: "End Directions Navigation?",
      stopDirectionsButtonPrompt: "Disabling location will close the active directions to this place. Are you sure you want to stop directions?",
      stopDirectionsGpsLostPrompt: "GPS signal was lost or turned off. Would you like to end directions, or keep navigating and re-enable GPS?",
      stopDirectionsConfirm: "End Directions",
      keepDirections: "Keep Directions",
    };
    if (key === "placesCount" && values) return `${values.count} places`;
    return translations[key] || key;
  },
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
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

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({ user: null, isAuthenticated: false }),
}));

vi.mock("./hooks/use-transport-routes", () => ({
  useHubRoutes: () => ({ data: null }),
}));

const mockPlace: PlaceFlatView = {
  id: "place-1",
  name: "Al-Bahr Mosque",
  slug: "al-bahr-mosque",
  shortDescription: "Historical mosque in Damietta",
  latitude: 31.4175,
  longitude: 31.8144,
  address: "Damietta",
  phone: null,
  email: null,
  website: null,
  facebook: null,
  instagram: null,
  googleMapsUrl: null,
  openingHours: null,
  viewCount: 100,
  coverImageUrl: null,
  isFallbackLocale: false,
  mediaCount: { images: 0, videos: 0 },
  category: {
    id: "cat-1",
    name: "Religious",
    slug: "religious",
    icon: "landmark",
    color: "#0075ff",
  },
  status: "PUBLISHED",
  isFeatured: false,
  isVerified: true,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("LocationPermissionDialog", () => {
  it("renders permission denied message and guidance tip", () => {
    render(
      <LocationPermissionDialog
        isOpen={true}
        errorCode="PERMISSION_DENIED"
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Location & GPS Required")).toBeDefined();
    expect(
      screen.getByText(
        "Location permission was denied. Please allow location access in your browser or site settings to get directions.",
      ),
    ).toBeDefined();
    expect(
      screen.getByText(
        "Tip: Tap the lock icon in your browser address bar to allow location permissions.",
      ),
    ).toBeDefined();
    expect(screen.getByText("Try Again")).toBeDefined();
    expect(screen.getByText("Close")).toBeDefined();
  });

  it("renders GPS disabled message and tip when errorCode is POSITION_UNAVAILABLE", () => {
    render(
      <LocationPermissionDialog
        isOpen={true}
        errorCode="POSITION_UNAVAILABLE"
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        "GPS or location service appears to be turned off. Please enable GPS on your device to calculate your route.",
      ),
    ).toBeDefined();
    expect(
      screen.getByText(
        "Tip: Turn on Location in your device quick settings or system settings.",
      ),
    ).toBeDefined();
  });

  it("triggers onRetry when clicking Try Again", () => {
    const handleRetry = vi.fn();
    render(
      <LocationPermissionDialog
        isOpen={true}
        errorCode="PERMISSION_DENIED"
        onRetry={handleRetry}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByText("Try Again"));
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it("triggers onClose when clicking Close", () => {
    const handleClose = vi.fn();
    render(
      <LocationPermissionDialog
        isOpen={true}
        errorCode="PERMISSION_DENIED"
        onRetry={vi.fn()}
        onClose={handleClose}
      />,
    );

    fireEvent.click(screen.getByText("Close"));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("does not render when isOpen is false", () => {
    const { container } = render(
      <LocationPermissionDialog
        isOpen={false}
        errorCode="PERMISSION_DENIED"
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});

describe("SelectedPlacePanel with isLocating state", () => {
  it("disables directions button and shows locating text when isLocating is true", () => {
    const onRequestDirections = vi.fn();
    render(
      <SelectedPlacePanel
        place={mockPlace}
        onClose={vi.fn()}
        onRequestDirections={onRequestDirections}
        isLocating={true}
      />,
    );

    const button = screen.getByRole("button", { name: /Locating/i });
    expect(button).toBeDefined();
    expect(button.hasAttribute("disabled")).toBe(true);

    fireEvent.click(button);
    expect(onRequestDirections).not.toHaveBeenCalled();
  });
});

describe("useUserLocation hook", () => {
  const originalGeolocation = navigator.geolocation;

  afterEach(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: originalGeolocation,
      configurable: true,
      writable: true,
    });
  });

  it("resolves coords when getCurrentPosition succeeds", async () => {
    const mockGetCurrentPosition = vi.fn((success) => {
      success({
        coords: {
          latitude: 31.42,
          longitude: 31.81,
        },
      });
    });

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: mockGetCurrentPosition,
        watchPosition: vi.fn(),
        clearWatch: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const { result } = renderHook(() => useUserLocation());

    let coords;
    await act(async () => {
      coords = await result.current.requestLocation();
    });

    expect(coords).toEqual({ latitude: 31.42, longitude: 31.81 });
    expect(result.current.location).toEqual({ latitude: 31.42, longitude: 31.81 });
    expect(result.current.error).toBeNull();
    expect(result.current.errorCode).toBeNull();
  });

  it("rejects with PERMISSION_DENIED when user blocks location", async () => {
    const mockGetCurrentPosition = vi.fn((_, error) => {
      error({
        code: 1, // PERMISSION_DENIED
        message: "User denied Geolocation",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    });

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: mockGetCurrentPosition,
        watchPosition: vi.fn(),
        clearWatch: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const { result } = renderHook(() => useUserLocation());

    await act(async () => {
      try {
        await result.current.requestLocation();
      } catch (err: unknown) {
        const errorObj = err as { code: string };
        expect(errorObj.code).toBe("PERMISSION_DENIED");
      }
    });

    expect(result.current.location).toBeNull();
    expect(result.current.errorCode).toBe("PERMISSION_DENIED");
  });

  it("supports startWatchingLocation and stopWatchingLocation", () => {
    let watchSuccessCallback: ((pos: unknown) => void) | null = null;
    const mockWatchPosition = vi.fn((success) => {
      watchSuccessCallback = success;
      return 12345;
    });
    const mockClearWatch = vi.fn();

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: mockWatchPosition,
        clearWatch: mockClearWatch,
      },
      configurable: true,
      writable: true,
    });

    const { result } = renderHook(() => useUserLocation());

    act(() => {
      result.current.startWatchingLocation();
    });

    expect(mockWatchPosition).toHaveBeenCalledTimes(1);

    // Simulate location update
    act(() => {
      if (watchSuccessCallback) {
        watchSuccessCallback({
          coords: {
            latitude: 31.43,
            longitude: 31.82,
          },
        });
      }
    });

    expect(result.current.location).toEqual({ latitude: 31.43, longitude: 31.82 });

    act(() => {
      result.current.stopWatchingLocation();
    });

    expect(mockClearWatch).toHaveBeenCalledWith(12345);
  });

  it("calls onError callback when watchPosition encounters an error", () => {
    let watchErrorCallback: ((err: unknown) => void) | null = null;
    const mockWatchPosition = vi.fn((_success, error) => {
      watchErrorCallback = error;
      return 67890;
    });

    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: mockWatchPosition,
        clearWatch: vi.fn(),
      },
      configurable: true,
      writable: true,
    });

    const { result } = renderHook(() => useUserLocation());
    const onError = vi.fn();

    act(() => {
      result.current.startWatchingLocation(undefined, onError);
    });

    // Simulate GPS lost / position unavailable error
    act(() => {
      if (watchErrorCallback) {
        watchErrorCallback({
          code: 2,
          message: "Position unavailable",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        });
      }
    });

    expect(onError).toHaveBeenCalledWith({
      code: "POSITION_UNAVAILABLE",
      message: "Position unavailable",
    });
    expect(result.current.errorCode).toBe("POSITION_UNAVAILABLE");
  });
});

describe("StopDirectionsDialog", () => {
  it("renders button-triggered prompt and destination name", () => {
    render(
      <StopDirectionsDialog
        isOpen={true}
        trigger="BUTTON"
        destinationName="Ras El Bar Lighthouse"
        onConfirmStop={vi.fn()}
        onKeepDirections={vi.fn()}
      />,
    );

    expect(screen.getByText("End Directions Navigation?")).toBeDefined();
    expect(screen.getByText("Ras El Bar Lighthouse")).toBeDefined();
    expect(
      screen.getByText(
        "Disabling location will close the active directions to this place. Are you sure you want to stop directions?",
      ),
    ).toBeDefined();
    expect(screen.getByText("End Directions")).toBeDefined();
    expect(screen.getByText("Keep Directions")).toBeDefined();
  });

  it("renders GPS lost prompt when trigger is GPS_LOST", () => {
    render(
      <StopDirectionsDialog
        isOpen={true}
        trigger="GPS_LOST"
        onConfirmStop={vi.fn()}
        onKeepDirections={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        "GPS signal was lost or turned off. Would you like to end directions, or keep navigating and re-enable GPS?",
      ),
    ).toBeDefined();
  });

  it("triggers onConfirmStop when clicking End Directions", () => {
    const handleConfirmStop = vi.fn();
    render(
      <StopDirectionsDialog
        isOpen={true}
        trigger="BUTTON"
        onConfirmStop={handleConfirmStop}
        onKeepDirections={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByText("End Directions"));
    expect(handleConfirmStop).toHaveBeenCalledTimes(1);
  });

  it("triggers onKeepDirections when clicking Keep Directions", () => {
    const handleKeep = vi.fn();
    render(
      <StopDirectionsDialog
        isOpen={true}
        trigger="BUTTON"
        onConfirmStop={vi.fn()}
        onKeepDirections={handleKeep}
      />,
    );

    fireEvent.click(screen.getByText("Keep Directions"));
    expect(handleKeep).toHaveBeenCalledTimes(1);
  });

  it("does not render when isOpen is false", () => {
    const { container } = render(
      <StopDirectionsDialog
        isOpen={false}
        trigger="BUTTON"
        onConfirmStop={vi.fn()}
        onKeepDirections={vi.fn()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});
