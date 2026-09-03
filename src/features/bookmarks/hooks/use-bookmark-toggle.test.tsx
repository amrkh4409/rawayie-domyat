import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import { useBookmarkToggle } from "./use-bookmark-toggle";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockAddBookmark = vi.hoisted(() => vi.fn());
const mockRemoveBookmark = vi.hoisted(() => vi.fn());
const mockGetBookmarks = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/bookmarks", () => ({
  addBookmark: (id: string) => mockAddBookmark(id),
  removeBookmark: (id: string) => mockRemoveBookmark(id),
  getBookmarks: (...args: unknown[]) => mockGetBookmarks(...args),
}));

const mockSession = vi.hoisted(() => vi.fn());
vi.mock("@/providers/session-provider", () => ({
  useSession: () => mockSession(),
}));

import { toast } from "sonner";

function wrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSession.mockReturnValue({ user: { id: "u1" } });
  mockGetBookmarks.mockResolvedValue({
    items: [],
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
  });
});

describe("useBookmarkToggle", () => {
  it("not bookmarked: toggle() adds and confirms with success toast", async () => {
    mockAddBookmark.mockImplementation(
      () =>
        new Promise((resolve) => setTimeout(() => resolve({ id: "real-id" }), 50)),
    );

    const { result } = renderHook(() => useBookmarkToggle("a1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isBookmarked).toBe(false));

    act(() => result.current.toggle());

    await waitFor(() => expect(mockAddBookmark).toHaveBeenCalledWith("a1"));
    // Optimistic flip to bookmarked before the deferred response resolves.
    await waitFor(() => expect(result.current.isBookmarked).toBe(true));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("added"));
  });

  it("bookmarked: toggle() removes and confirms with success toast", async () => {
    mockRemoveBookmark.mockImplementation(
      () =>
        new Promise((resolve) => setTimeout(() => resolve({}), 50)),
    );
    mockGetBookmarks.mockResolvedValue({
      items: [
        {
          id: "bm-1",
          articleId: "a1",
          createdAt: new Date().toISOString(),
          article: { id: "a1", slug: "x", title: null },
        },
      ],
      page: 1,
      limit: 100,
      total: 1,
      totalPages: 1,
    });

    const { result } = renderHook(() => useBookmarkToggle("a1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isBookmarked).toBe(true));

    act(() => result.current.toggle());

    await waitFor(() => expect(mockRemoveBookmark).toHaveBeenCalledWith("bm-1"));
    await waitFor(() => expect(result.current.isBookmarked).toBe(false));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("removed"));
  });

  it("network failure: reverts to prior state with an error toast, not stuck optimistic", async () => {
    mockAddBookmark.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useBookmarkToggle("a1"), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isBookmarked).toBe(false));

    act(() => result.current.toggle());
    await waitFor(() => expect(mockAddBookmark).toHaveBeenCalledWith("a1"));

    // Real failure -> revert to prior (unbookmarked) state + error toast,
    // never stuck in the optimistic bookmarked state.
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("add"));
    await waitFor(() => expect(result.current.isBookmarked).toBe(false));
  });
});
