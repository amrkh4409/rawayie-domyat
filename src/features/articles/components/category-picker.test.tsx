import { describe, expect, it, vi, beforeAll } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { CategoryPicker } from "./category-picker";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) =>
    key === "categoryPlaceholder" ? "اختر قسمًا" : key,
}));

// Radix Select positions its portal with ResizeObserver and scrolls focused
// items into view — neither exists in jsdom; neutralize them so the component
// can mount and open.
beforeAll(() => {
  if (typeof ResizeObserver === "undefined") {
    class RO {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = RO;
  }
  if (typeof Element.prototype.scrollIntoView !== "function") {
    Element.prototype.scrollIntoView = () => {};
  }
});

const categories = [
  { id: "c1", slug: "culture", parentId: null, order: 1, name: "الثقافة", description: null, isFallbackLocale: false },
  { id: "c2", slug: "beaches", parentId: null, order: 2, name: "الشواطئ", description: null, isFallbackLocale: false },
  { id: "c3", slug: "heritage", parentId: null, order: 3, name: "التراث", description: null, isFallbackLocale: false },
];

describe("CategoryPicker", () => {
  it("renders the placeholder when no value is set", () => {
    render(<CategoryPicker categories={categories} onChange={() => {}} />);
    expect(screen.getByRole("combobox").textContent).toContain("اختر قسمًا");
  });

  it("renders the full category list passed to it", () => {
    render(<CategoryPicker categories={categories} onChange={() => {}} />);
    fireEvent.click(screen.getByRole("combobox"));

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(options[0].textContent).toContain("الثقافة");
    expect(options[1].textContent).toContain("الشواطئ");
    expect(options[2].textContent).toContain("التراث");
  });

  it("calls onChange with the correct id when an option is selected", () => {
    const onChange = vi.fn();
    render(<CategoryPicker categories={categories} value="c1" onChange={onChange} />);

    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name: "الشواطئ" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("c2");
  });

  it("shows the selected category in the trigger", () => {
    render(<CategoryPicker categories={categories} value="c3" onChange={() => {}} />);
    expect(screen.getByRole("combobox").textContent).toContain("التراث");
  });
});