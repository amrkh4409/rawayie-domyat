import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CategoryTreeAdmin } from "./category-tree-admin";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

const mockGetCategories = vi.hoisted(() => vi.fn());
const mockGetAdminCategories = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/categories", () => ({
  getCategories: (params: unknown) => mockGetCategories(params),
  getAdminCategories: (params: unknown) => mockGetAdminCategories(params),
  deleteCategory: (id: string) => mockDelete(id),
}));

const mockRole = vi.hoisted(() => vi.fn());
vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({ user: { id: "u1", role: mockRole() }, isLoading: false }),
}));

const categories = [
  {
    id: "c1",
    slug: "news",
    parentId: null,
    order: 0,
    name: "أخبار",
    description: null,
    isFallbackLocale: false,
  },
  {
    id: "c2",
    slug: "local",
    parentId: "c1",
    order: 0,
    name: "محلي",
    description: null,
    isFallbackLocale: false,
  },
];

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("CategoryTreeAdmin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCategories.mockResolvedValue({ items: categories, page: 1, limit: 100 });
    mockGetAdminCategories.mockResolvedValue({ items: [], page: 1, limit: 100 });
  });

  afterEach(() => {
    cleanup();
  });

  it("nests a child category under its parent in the tree", async () => {
    mockRole.mockReturnValue("EDITOR");
    renderWithClient(<CategoryTreeAdmin />);

    expect(await screen.findByText("أخبار")).toBeTruthy();
    expect(screen.getByText("محلي")).toBeTruthy();
  });

  it("EDITOR sees a non-actionable delete indicator, not a delete button", async () => {
    mockRole.mockReturnValue("EDITOR");
    renderWithClient(<CategoryTreeAdmin />);
    await screen.findByText("أخبار");

    expect(screen.queryByRole("button", { name: "delete" })).toBeNull();
    const dashes = screen.getAllByTitle("adminOnly");
    expect(dashes.length).toBe(2);
    expect(dashes[0].textContent).toBe("—");
  });

  it("ADMIN sees actionable delete buttons and confirms before deleting", async () => {
    mockRole.mockReturnValue("ADMIN");
    renderWithClient(<CategoryTreeAdmin />);
    await screen.findByText("أخبار");

    const deleteButtons = screen.getAllByRole("button", { name: "delete" });
    expect(deleteButtons.length).toBe(2);

    fireEvent.click(deleteButtons[0]);
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "delete" }));
    await act(async () => {});
    expect(mockDelete).toHaveBeenCalledWith("c1");
  });
});
