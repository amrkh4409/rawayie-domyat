import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MenuBuilder } from "./menu-builder";
import type { MenuView } from "@/types/api/menu";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockTree = [
  {
    id: "item-1",
    menuId: "menu-1",
    parentId: null,
    url: "/articles",
    target: "_self",
    order: 0,
    icon: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    translations: [
      { id: "itr-1", menuItemId: "item-1", locale: "AR" as const, label: "المقالات" },
      { id: "itr-2", menuItemId: "item-1", locale: "EN" as const, label: "Articles" },
    ],
    children: [
      {
        id: "item-sub-1",
        menuId: "menu-1",
        parentId: "item-1",
        url: "/categories",
        target: "_self",
        order: 0,
        icon: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        translations: [
          { id: "itr-3", menuItemId: "item-sub-1", locale: "AR" as const, label: "التصنيفات" },
          { id: "itr-4", menuItemId: "item-sub-1", locale: "EN" as const, label: "Categories" },
        ],
        children: [],
      },
    ],
  },
];

const mockMenus: MenuView[] = [
  {
    id: "menu-1",
    name: "Main Navigation",
    location: "NAVBAR",
    isPublished: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [],
    tree: mockTree,
  },
];

const mockUseAdminMenus = vi.hoisted(() => vi.fn());
const mockUseAdminMenu = vi.hoisted(() => vi.fn());
const mockCreateMenuMutate = vi.hoisted(() => vi.fn());
const mockUpdateMenuMutate = vi.hoisted(() => vi.fn());
const mockDeleteMenuMutate = vi.hoisted(() => vi.fn());
const mockCreateItemMutate = vi.hoisted(() => vi.fn());
const mockUpdateItemMutate = vi.hoisted(() => vi.fn());
const mockDeleteItemMutate = vi.hoisted(() => vi.fn());
const mockReorderItemsMutate = vi.hoisted(() => vi.fn());

vi.mock("../hooks/use-menus", () => ({
  useAdminMenus: () => mockUseAdminMenus(),
  useAdminMenu: (id: string | null) => mockUseAdminMenu(id),
  useCreateMenu: () => ({ mutateAsync: mockCreateMenuMutate, isPending: false }),
  useUpdateMenu: () => ({ mutateAsync: mockUpdateMenuMutate, isPending: false }),
  useDeleteMenu: () => ({ mutateAsync: mockDeleteMenuMutate, isPending: false }),
  useCreateMenuItem: () => ({ mutateAsync: mockCreateItemMutate, isPending: false }),
  useUpdateMenuItem: () => ({ mutateAsync: mockUpdateItemMutate, isPending: false }),
  useDeleteMenuItem: () => ({ mutateAsync: mockDeleteItemMutate, isPending: false }),
  useReorderMenuItems: () => ({ mutateAsync: mockReorderItemsMutate, isPending: false }),
}));

describe("MenuBuilder", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    mockUseAdminMenus.mockReturnValue({
      data: mockMenus,
      isLoading: false,
    });
    mockUseAdminMenu.mockImplementation((id: string | null) => ({
      data: mockMenus.find((m) => m.id === id) || null,
      isLoading: false,
    }));
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MenuBuilder />
      </QueryClientProvider>,
    );

  it("renders the menu management interface and horizontal pill tabs", () => {
    renderComponent();

    // Verify header and menu pill tabs
    expect(screen.getByText("title")).toBeDefined();
    expect(screen.getByText("Main Navigation")).toBeDefined();
    expect(screen.getAllByText("locations.NAVBAR").length).toBeGreaterThan(0);
  });

  it("displays items hierarchy with parent and child items", () => {
    renderComponent();

    // Root item and child item should be rendered
    expect(screen.getByText("المقالات")).toBeDefined();
    expect(screen.getByText("التصنيفات")).toBeDefined();
  });

  it("opens create item dialog when clicking add root item button", () => {
    renderComponent();

    const addButtons = screen.getAllByRole("button");
    const addRootBtn = addButtons.find((btn) => btn.textContent?.includes("addRootItem"));
    expect(addRootBtn).toBeDefined();
    if (addRootBtn) {
      fireEvent.click(addRootBtn);
    }

    // Dialog input label and live preview header should appear
    expect(screen.getByText(/itemLabelAr/)).toBeDefined();
    expect(screen.getByText("itemPreview")).toBeDefined();
  });

  it("switches to live preview mode", () => {
    renderComponent();

    const previewTabBtn = screen.getByText("previewTab");
    fireEvent.click(previewTabBtn);

    // Live preview elements should be visible
    expect(screen.getByText(/previewHint/)).toBeDefined();
    expect(screen.getByText("previewModeNavbar")).toBeDefined();
  });
});
