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

vi.mock("./bookmark-button", () => ({
  BookmarkButton: ({ articleId }: { articleId: string }) => (
    <button type="button" data-bookmark={articleId}>
      bookmark
    </button>
  ),
}));

import { ArticleCard } from "./article-card";
import type { ArticleFlatView } from "@/types/api/article";

const base: ArticleFlatView = {
  id: "a1",
  slug: "good-news",
  status: "PUBLISHED",
  author: { id: "u1", name: "Nadia" },
  categoryId: null,
  cover: null,
  title: "Domyat sails",
  excerpt: "A short excerpt.",
  publishedAt: "2026-08-24T10:00:00Z",
  scheduledAt: null,
  viewCount: 12,
  isFallbackLocale: false,
};

describe("ArticleCard", () => {
  it("renders title, excerpt, author, and formatted date", () => {
    render(<ArticleCard article={base} />);
    expect(screen.getByText("Domyat sails")).toBeTruthy();
    expect(screen.getByText("A short excerpt.")).toBeTruthy();
    expect(screen.getByText("Nadia")).toBeTruthy();
    expect(screen.getByRole("time")).toBeTruthy();
  });

  it("links to the article slug", () => {
    const { container } = render(<ArticleCard article={base} />);
    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toBe("/articles/good-news");
  });

  it("renders without crash when excerpt and publishedAt are null (§12)", () => {
    render(
      <ArticleCard
        article={{ ...base, excerpt: null, publishedAt: null }}
      />,
    );
    expect(screen.getByText("Domyat sails")).toBeTruthy();
    expect(screen.getByText("Nadia")).toBeTruthy();
    // No literal "null" text may leak into the DOM.
    expect(screen.queryByText("null")).toBeNull();
  });

  it("renders with null title and still shows the fallback alt", () => {
    const { container } = render(<ArticleCard article={{ ...base, title: null }} />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(screen.queryByText("null")).toBeNull();
  });

  it("renders the resolved cover URL and its alt when the article has one (§39.15)", () => {
    const { container } = render(
      <ArticleCard
        article={{
          ...base,
          cover: {
            id: "c1",
            url: "https://cdn.example.com/covers/corniche.webp",
            alt: "Damietta Corniche",
          },
        }}
      />,
    );
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe(
      "https://cdn.example.com/covers/corniche.webp",
    );
    expect(img?.getAttribute("alt")).toBe("Damietta Corniche");
  });

  it("renders the bookmark button wired to the article id", () => {
    const { container } = render(<ArticleCard article={base} />);
    const bookmark = container.querySelector("[data-bookmark]");
    expect(bookmark?.getAttribute("data-bookmark")).toBe("a1");
  });
});