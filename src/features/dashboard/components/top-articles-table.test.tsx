import { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
  }: {
    href: string;
    children: ReactNode;
  }) => <a href={href}>{children}</a>,
}));

vi.mock("@/lib/api/dashboard", () => ({
  getTopArticles: vi.fn(),
}));

import type { Mock } from "vitest";
import { getTopArticles } from "@/lib/api/dashboard";
import type { TopArticleItem } from "@/types/api/dashboard";
import { TopArticlesTable } from "./top-articles-table";

function sampleArticles(): TopArticleItem[] {
  return [
    {
      id: "a1",
      slug: "article-1",
      viewCount: 10,
      bookmarkCount: 2,
      title: "العنوان الأول",
    },
    {
      id: "a2",
      slug: "article-2",
      viewCount: 33,
      bookmarkCount: 9,
      title: "العنوان الثاني",
    },
  ];
}

describe("TopArticlesTable", () => {
  it("renders the empty state (via admin.dashboard.topArticles) with no articles", async () => {
    (getTopArticles as Mock).mockResolvedValue([]);

    render(await TopArticlesTable());

    expect(screen.getByText("topArticles")).toBeTruthy();
  });

  it("renders one row per article with title link, views and bookmarks", async () => {
    (getTopArticles as Mock).mockResolvedValue(sampleArticles());

    render(await TopArticlesTable());

    expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2 rows

    const firstTitle = screen.getByText("العنوان الأول");
    expect(firstTitle.closest("a")?.getAttribute("href")).toBe("/articles/article-1");

    expect(screen.getByText("10")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("33")).toBeTruthy();
    expect(screen.getByText("9")).toBeTruthy();
  });
});