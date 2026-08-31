import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CategoryForm } from "./category-form";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const mockCreate = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());
const mockOnCreated = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/categories", () => ({
  createCategory: (body: unknown) => mockCreate(body),
  updateCategory: (id: string, body: unknown) => mockUpdate(id, body),
}));

import type { CategoryView } from "@/types/api/category";

const categories: CategoryView[] = [
  {
    id: "c1",
    slug: "parent",
    parentId: null,
    order: 0,
    name: "أخبار",
    description: "أخبار دمياط",
    isFallbackLocale: false,
  },
];

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("CategoryForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("submits a create payload with translations and descriptions", async () => {
    renderWithClient(<CategoryForm categories={categories} onCreated={mockOnCreated} />);

    // Arabic tab is active by default
    const arNameInput = screen.getByLabelText("nameArAria");
    const arDescInput = screen.getByLabelText("descriptionArAria");

    fireEvent.change(arNameInput, { target: { value: "فن وثقافة" } });
    fireEvent.change(arDescInput, { target: { value: "أخبار الفنون والثقافة" } });

    // Switch to English tab
    const enTabTrigger = screen.getByRole("tab", { name: /tabEn/i });
    fireEvent.click(enTabTrigger);

    const enNameInput = screen.getByLabelText("nameEnAria");
    const enDescInput = screen.getByLabelText("descriptionEnAria");

    fireEvent.change(enNameInput, { target: { value: "Arts & Culture" } });
    fireEvent.change(enDescInput, { target: { value: "Arts and culture news" } });

    // Submit form
    fireEvent.click(screen.getByRole("button", { name: /newCategory/i }));
    await act(async () => {});

    expect(mockCreate).toHaveBeenCalledWith({
      parentId: null,
      order: 0,
      translations: [
        { locale: "AR", name: "فن وثقافة", description: "أخبار الفنون والثقافة" },
        { locale: "EN", name: "Arts & Culture", description: "Arts and culture news" },
      ],
    });
  });

  it("does not call createCategory when both language names are empty", async () => {
    renderWithClient(<CategoryForm categories={categories} onCreated={mockOnCreated} />);

    // Click submit with empty inputs
    fireEvent.click(screen.getByRole("button", { name: /newCategory/i }));
    await act(async () => {});

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("sends only Arabic translation when English name is left empty", async () => {
    renderWithClient(<CategoryForm categories={categories} onCreated={mockOnCreated} />);

    const arNameInput = screen.getByLabelText("nameArAria");
    fireEvent.change(arNameInput, { target: { value: "اقتصاد" } });

    // Submit with only AR
    fireEvent.click(screen.getByRole("button", { name: /newCategory/i }));
    await act(async () => {});

    expect(mockCreate).toHaveBeenCalledWith({
      parentId: null,
      order: 0,
      translations: [
        { locale: "AR", name: "اقتصاد" },
      ],
    });
  });
});
