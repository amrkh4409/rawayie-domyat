import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import { useBookmarkSet } from "./use-bookmark-set";

const mockGetBookmarks = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/bookmarks", () => ({
  getBookmarks: (...args: unknown[]) => mockGetBookmarks(...args),
}));

const mockSession = vi.hoisted(() => vi.fn());
vi.mock("@/providers/session-provider", () => ({
  useSession: () => mockSession(),
}));

function wrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useBookmarkSet", () => {
  it("returns an empty Map for a logged-out visitor and never fetches", () => {
    mockSession.mockReturnValue({ user: null });

    const { result } = renderHook(() => useBookmarkSet(), {
      wrapper: wrapper(),
    });

    expect(result.current).toBeInstanceOf(Map);
    expect(result.current.size).toBe(0);
    expect(mockGetBookmarks).not.toHaveBeenCalled();
  });

  it("returns a Map of articleId -> bookmarkId for a logged-in user", async () => {
    mockSession.mockReturnValue({ user: { id: "u1" } });
    mockGetBookmarks.mockResolvedValue({
      items: [
        { id: "bm1", articleId: "a1" },
        { id: "bm2", articleId: "a2" },
      ],
      page: 1,
      limit: 100,
      total: 2,
      totalPages: 1,
    });

    const { result } = renderHook(() => useBookmarkSet(), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.size).toBe(2));
    expect(result.current.get("a1")).toBe("bm1");
    expect(result.current.get("a2")).toBe("bm2");
    expect(mockGetBookmarks).toHaveBeenCalledWith({ limit: 100 });
  });

  it("returns an empty Map when the fetch returns no items", async () => {
    mockSession.mockReturnValue({ user: { id: "u1" } });
    mockGetBookmarks.mockResolvedValue({
      items: [],
      page: 1,
      limit: 100,
      total: 0,
      totalPages: 0,
    });

    const { result } = renderHook(() => useBookmarkSet(), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.size).toBe(0));
  });
});
