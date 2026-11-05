import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HeaderSearch } from "./header-search";

const mockPush = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      "nav.search": "Search",
      "nav.searchOpen": "Open search",
      "nav.searchClose": "Close search",
      "nav.searchPlaceholder": "Search articles…",
      "nav.back": "Back",
      "nav.clearSearch": "Clear search",
    };
    return map[key] ?? key;
  },
}));

describe("HeaderSearch Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders trigger buttons in closed state", () => {
    render(<HeaderSearch open={false} onOpenChange={vi.fn()} />);

    const buttons = screen.getAllByRole("button", { name: "Open search" });
    expect(buttons.length).toBeGreaterThanOrEqual(1);

    // Mobile overlay should not be rendered
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("toggles search when clicking the trigger button", () => {
    const onOpenChange = vi.fn();
    render(<HeaderSearch open={false} onOpenChange={onOpenChange} />);

    const buttons = screen.getAllByRole("button", { name: "Open search" });
    fireEvent.click(buttons[0]);

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("renders mobile takeover overlay with back button and input when open", () => {
    render(<HeaderSearch open={true} onOpenChange={vi.fn()} />);

    // Mobile back button should be visible
    const backBtn = screen.getByRole("button", { name: "Back" });
    expect(backBtn).toBeDefined();

    // Inputs should exist
    const inputs = screen.getAllByPlaceholderText("Search articles…");
    expect(inputs.length).toBe(2); // Mobile + Desktop inputs
  });

  it("closes search when clicking mobile back button", () => {
    const onOpenChange = vi.fn();
    render(<HeaderSearch open={true} onOpenChange={onOpenChange} />);

    const backBtn = screen.getByRole("button", { name: "Back" });
    fireEvent.click(backBtn);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes search when clicking backdrop", () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <HeaderSearch open={true} onOpenChange={onOpenChange} />,
    );

    const backdrop = container.querySelector('[role="presentation"]');
    expect(backdrop).not.toBeNull();
    if (backdrop) {
      fireEvent.click(backdrop);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    }
  });

  it("closes search when pressing Escape key", () => {
    const onOpenChange = vi.fn();
    render(<HeaderSearch open={true} onOpenChange={onOpenChange} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows clear button when text is entered and clears input on click", () => {
    render(<HeaderSearch open={true} onOpenChange={vi.fn()} />);

    // Initially no clear buttons
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();

    const inputs = screen.getAllByPlaceholderText("Search articles…");
    const mobileInput = inputs[0] as HTMLInputElement;

    fireEvent.change(mobileInput, { target: { value: "دمياط" } });
    expect(mobileInput.value).toBe("دمياط");

    // Clear buttons appear (both mobile and desktop)
    const clearBtns = screen.getAllByRole("button", { name: "Clear search" });
    expect(clearBtns.length).toBe(2);

    fireEvent.click(clearBtns[0]);
    expect(mobileInput.value).toBe("");
  });

  it("navigates to /search?q=... and closes search on form submit", () => {
    const onOpenChange = vi.fn();
    render(<HeaderSearch open={true} onOpenChange={onOpenChange} />);

    const inputs = screen.getAllByPlaceholderText("Search articles…");
    const mobileInput = inputs[0];

    fireEvent.change(mobileInput, { target: { value: "أثاث دمياط" } });
    fireEvent.submit(mobileInput.closest("form")!);

    expect(mockPush).toHaveBeenCalledWith(
      "/search?q=%D8%A3%D8%AB%D8%A7%D8%AB%20%D8%AF%D9%85%D9%8A%D8%A7%D8%B7",
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not navigate when submitting empty or whitespace search", () => {
    const onOpenChange = vi.fn();
    render(<HeaderSearch open={true} onOpenChange={onOpenChange} />);

    const inputs = screen.getAllByPlaceholderText("Search articles…");
    const mobileInput = inputs[0];

    fireEvent.submit(mobileInput.closest("form")!);
    expect(mockPush).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
