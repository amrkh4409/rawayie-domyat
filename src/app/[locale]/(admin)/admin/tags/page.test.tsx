import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AdminTagsPage from "./page";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

const mockGetTags = vi.hoisted(() => vi.fn());
const mockCreateTag = vi.hoisted(() => vi.fn());
const mockDeleteTag = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/tags", () => ({
  getTags: (params: unknown) => mockGetTags(params),
  getAdminTags: (params: unknown) => mockGetTags(params),
  createTag: (body: unknown) => mockCreateTag(body),
  deleteTag: (id: string) => mockDeleteTag(id),
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("AdminTagsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTags.mockResolvedValue({
      items: [
        {
          id: "t1",
          slug: "health",
          translations: [{ locale: "AR", name: "صحة" }],
          isComplete: true,
        },
      ],
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders existing tags", async () => {
    renderWithClient(<AdminTagsPage />);
    expect(await screen.findByText("صحة")).toBeTruthy();
    expect(mockGetTags).toHaveBeenCalledWith(
      expect.objectContaining({ search: undefined, page: 1, limit: 12 }),
    );
  });

  it("debounces the search term into the API query", async () => {
    renderWithClient(<AdminTagsPage />);
    await screen.findByText("صحة");

    const input = screen.getByRole("textbox", { name: "searchAria" });
    fireEvent.change(input, { target: { value: "اقتصاد" } });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });

    expect(mockGetTags).toHaveBeenCalledWith(
      expect.objectContaining({ search: "اقتصاد", page: 1 }),
    );
  });

  it("creates a standalone tag with only an Arabic name", async () => {
    renderWithClient(<AdminTagsPage />);
    await screen.findByText("صحة");

    // Open create dialog
    fireEvent.click(screen.getByRole("button", { name: "newTag" }));

    // Type in Arabic input
    const input = screen.getByRole("textbox", { name: "nameArAria" });
    fireEvent.change(input, { target: { value: "اقتصاد" } });

    // Click submit in dialog
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "newTag" }));
    await act(async () => {});

    expect(mockCreateTag).toHaveBeenCalledWith({
      translations: [{ locale: "AR", name: "اقتصاد" }],
    });
  });

  it("does not create an empty tag", async () => {
    renderWithClient(<AdminTagsPage />);
    await screen.findByText("صحة");

    // Open create dialog
    fireEvent.click(screen.getByRole("button", { name: "newTag" }));

    const dialog = screen.getByRole("dialog");
    const submitButton = within(dialog).getByRole("button", { name: "newTag" });
    expect(submitButton.closest("button")?.disabled).toBe(true);
  });

  it("deletes a tag through a confirm dialog", async () => {
    renderWithClient(<AdminTagsPage />);
    await screen.findByText("صحة");

    fireEvent.click(screen.getAllByRole("button", { name: "delete" })[0]);
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "delete" }));
    await act(async () => {});

    expect(mockDeleteTag).toHaveBeenCalledWith("t1");
  });
});
