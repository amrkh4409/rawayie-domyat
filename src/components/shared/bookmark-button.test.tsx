import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";

import { BookmarkButton } from "./bookmark-button";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const mockGetBookmarks = vi.hoisted(() => vi.fn());
const mockAddBookmark = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/bookmarks", () => ({
  getBookmarks: (...args: unknown[]) => mockGetBookmarks(...args),
  addBookmark: (id: string) => mockAddBookmark(id),
  removeBookmark: vi.fn(),
}));

const mockSession = vi.hoisted(() => vi.fn());
vi.mock("@/providers/session-provider", () => ({
  useSession: () => mockSession(),
}));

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
  mockGetBookmarks.mockResolvedValue({
    items: [],
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
  });
});

describe("BookmarkButton", () => {
  it("renders nothing for a guest", () => {
    mockSession.mockReturnValue({ user: null });
    const { container } = render(<BookmarkButton articleId="a1" />, {
      wrapper: wrapper(),
    });
    expect(container.firstChild).toBeNull();
  });

  it("renders an add-labeled button for a logged-in user not yet bookmarked", async () => {
    mockSession.mockReturnValue({ user: { id: "u1" } });
    render(<BookmarkButton articleId="a1" />, { wrapper: wrapper() });
    const btn = await screen.findByRole("button");
    expect(btn.getAttribute("aria-label")).toBe("add");
  });

  it("renders a remove-labeled button when already bookmarked", async () => {
    mockSession.mockReturnValue({ user: { id: "u1" } });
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
    render(<BookmarkButton articleId="a1" />, { wrapper: wrapper() });
    const btn = await screen.findByRole("button");
    await waitFor(() => expect(btn.getAttribute("aria-label")).toBe("remove"));
  });
});
