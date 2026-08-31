import { describe, expect, it, vi, beforeAll } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { CategoryPicker } from "./category-picker";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      categoryPlaceholder: "اختر قسمًا",
      addCategory: "إضافة قسم جديد",
      createCategoryDialogTitle: "إنشاء قسم جديد",
      nameAr: "الاسم بالعربية",
      nameEn: "الاسم بالإنجليزية",
      createCategoryAction: "إنشاء القسم",
      saved: "تم الحفظ",
    };
    return map[key] ?? key;
  },
}));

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

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

describe("CategoryPicker", () => {
  it("renders the placeholder when no value is set", () => {
    renderWithClient(<CategoryPicker categories={categories} onChange={() => {}} />);
    expect(screen.getByRole("combobox").textContent).toContain("اختر قسمًا");
  });

  it("renders the full category list passed to it and the create new action", () => {
    renderWithClient(<CategoryPicker categories={categories} onChange={() => {}} />);
    fireEvent.click(screen.getByRole("combobox"));

    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole("option", { name: /الثقافة/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /الشواطئ/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /التراث/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /إضافة قسم جديد/ })).toBeTruthy();
  });

  it("calls onChange with the correct id when an option is selected", () => {
    const onChange = vi.fn();
    renderWithClient(<CategoryPicker categories={categories} value="c1" onChange={onChange} />);

    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name: /الشواطئ/ }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("c2");
  });

  it("shows the selected category in the trigger", () => {
    renderWithClient(<CategoryPicker categories={categories} value="c3" onChange={() => {}} />);
    expect(screen.getByRole("combobox").textContent).toContain("التراث");
  });

  it("sorts categories with parent and subcategories hierarchically", () => {
    const hierarchicalCategories = [
      { id: "sub1", slug: "museums", parentId: "c1", order: 2, name: "المتاحف", description: null, isFallbackLocale: false },
      { id: "c2", slug: "beaches", parentId: null, order: 2, name: "الشواطئ", description: null, isFallbackLocale: false },
      { id: "sub2", slug: "arts", parentId: "c1", order: 1, name: "الفنون", description: null, isFallbackLocale: false },
      { id: "c1", slug: "culture", parentId: null, order: 1, name: "الثقافة", description: null, isFallbackLocale: false },
    ];

    renderWithClient(<CategoryPicker categories={hierarchicalCategories} onChange={() => {}} />);
    fireEvent.click(screen.getByRole("combobox"));

    const options = screen.getAllByRole("option");
    // Culture (order 1 parent) -> Arts (sub order 1) -> Museums (sub order 2) -> Beaches (order 2 parent)
    expect(options[0].textContent).toContain("الثقافة");
    expect(options[1].textContent).toContain("الفنون");
    expect(options[2].textContent).toContain("المتاحف");
    expect(options[3].textContent).toContain("الشواطئ");
  });
});