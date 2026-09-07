import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { CommentThread } from "./comment-thread";

const renderCount = vi.hoisted(() => vi.fn());

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, opts?: { count?: number }) => {
    if (key === "count" && opts) renderCount(opts.count);
    return key;
  },
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

const mockGetComments = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/comments", () => ({
  getArticleComments: (...args: unknown[]) => mockGetComments(...args),
}));

vi.mock("./comment-node", () => ({
  CommentNode: ({ comment }: { comment: { id: string } }) => (
    <div data-testid={`node-${comment.id}`} />
  ),
}));

vi.mock("./comment-form", () => ({
  CommentForm: () => <div data-testid="comment-form" />,
}));

vi.mock("./comment-thread-skeleton", () => ({
  CommentThreadSkeleton: () => <div data-testid="skeleton" />,
}));

vi.mock("@/components/shared/error-state", () => ({
  ErrorState: ({ onRetry }: { onRetry?: () => void }) => (
    <button data-testid="retry" onClick={onRetry}>
      retry
    </button>
  ),
}));

function renderWith() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={qc}>
      <section data-testid="article-other-content">article body</section>
      <CommentThread articleId="a1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CommentThread", () => {
  it("shows skeleton while loading", () => {
    mockGetComments.mockReturnValue(new Promise(() => {}));
    renderWith();
    expect(screen.getByTestId("skeleton")).toBeTruthy();
    // article content is still present (error/loading is scoped, not blocking)
    expect(screen.getByTestId("article-other-content")).toBeTruthy();
  });

  it("renders error state scoped, without blocking outer article content", async () => {
    mockGetComments.mockRejectedValue(new Error("boom"));
    renderWith();
    await screen.findByTestId("retry");
    expect(screen.getByTestId("article-other-content")).toBeTruthy();
    expect(screen.queryByTestId("skeleton")).toBeNull();
  });

  it("renders empty message when there are no comments", async () => {
    mockGetComments.mockResolvedValue({
      items: [],
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
    renderWith();
    await screen.findByText("empty");
    // Empty list still has data, so count resolves to 0 (recursion over no nodes)
    expect(renderCount).toHaveBeenLastCalledWith(0);
  });

  it("renders root comment nodes and count of all nodes including nested replies", async () => {
    mockGetComments.mockResolvedValue({
      items: [
        {
          id: "root",
          replies: [{ id: "child" }, { id: "child2" }],
        },
        { id: "root2", replies: [] },
      ],
      page: 1,
      limit: 20,
    });
    renderWith();
    await waitFor(() => expect(screen.getByTestId("node-root")).toBeTruthy());
    expect(screen.getByTestId("node-root2")).toBeTruthy();
    // count = root(1) + child(1) + child2(1) + root2(1) = 4
    expect(renderCount).toHaveBeenLastCalledWith(4);
    expect(mockGetComments).toHaveBeenCalledWith("a1");
  });

  it("scrolls to hash element and applies highlight when comments finish loading", async () => {
    window.location.hash = "#comment-target";
    const scrollIntoViewMock = vi.fn();
    const targetDiv = document.createElement("div");
    targetDiv.id = "comment-target";
    targetDiv.scrollIntoView = scrollIntoViewMock;
    document.body.appendChild(targetDiv);

    mockGetComments.mockResolvedValue({
      items: [{ id: "target", replies: [] }],
      page: 1,
      limit: 20,
    });

    renderWith();

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "center",
      });
      expect(targetDiv.classList.contains("ring-primary")).toBe(true);
    });

    document.body.removeChild(targetDiv);
    window.location.hash = "";
  });
});
