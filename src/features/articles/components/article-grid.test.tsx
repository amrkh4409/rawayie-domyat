import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

vi.mock("@/components/shared/bookmark-button", () => ({
  BookmarkButton: () => (
    <button type="button">bookmark</button>
  ),
}));

import { ArticleGrid } from "./article-grid";
import { ArticleListCompact } from "./article-list-compact";
import type { ArticleFlatView } from "@/types/api/article";

function art(id: string, slug: string, title: string, viewCount = 0): ArticleFlatView {
  return {
    id,
    slug,
    status: "PUBLISHED",
    author: { id: "u1", name: "Nadia" },
    categoryId: null,
    cover: null,
    title,
    excerpt: null,
    publishedAt: "2026-08-24T10:00:00Z",
    scheduledAt: null,
    viewCount,
    isFallbackLocale: false,
  };
}

describe("ArticleGrid", () => {
  it("renders an EmptyState when there are no articles", () => {
    render(<ArticleGrid articles={[]} emptyTitle="لا توجد مقالات" />);
    expect(screen.getByText("لا توجد مقالات")).toBeTruthy();
  });

  it("renders one ArticleCard per article", () => {
    const { container } = render(
      <ArticleGrid
        articles={[art("a1", "one", "One"), art("a2", "two", "Two")]}
        emptyTitle="empty"
      />,
    );
    expect(screen.getByText("One")).toBeTruthy();
    expect(screen.getByText("Two")).toBeTruthy();
    expect(container.querySelectorAll("a")).toHaveLength(2);
  });
});

describe("ArticleListCompact", () => {
  it("renders ranks, titles, and view counts in order", () => {
    const { container } = render(
      <ArticleListCompact
        articles={[
          art("a1", "one", "Top title", 42),
          art("a2", "two", "Second title", 7),
        ]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);

    const first = items[0];
    expect(first.textContent).toContain("1");
    expect(first.textContent).toContain("Top title");
    expect(first.textContent).toContain("42");

    // Logical margin-inline-start:auto — pushes count to the trailing edge
    // in BOTH dir="rtl" (left) and dir="ltr" (right).
    expect(container.querySelector(".ms-auto")).toBeTruthy();
  });
});