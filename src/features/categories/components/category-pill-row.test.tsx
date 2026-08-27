import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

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

import { CategoryPillRow } from "./category-pill-row";
import type { CategoryView } from "@/types/api/category";

function cat(
  id: string,
  slug: string,
  name: string,
  order: number,
): CategoryView {
  return {
    id,
    slug,
    parentId: null,
    order,
    name,
    description: null,
    isFallbackLocale: false,
  };
}

describe("CategoryPillRow", () => {
  it("renders nothing when there are zero categories (§18)", () => {
    const { container } = render(<CategoryPillRow categories={[]} />);
    expect(container.querySelector("div")).toBeNull();
  });

  it("renders one pill link per category", () => {
    render(
      <CategoryPillRow
        categories={[
          cat("c1", "news", "أخبار", 1),
          cat("c2", "culture", "ثقافة", 2),
        ]}
      />,
    );
    expect(screen.getByText("أخبار")).toBeTruthy();
    expect(screen.getByText("ثقافة")).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("scrolls horizontally over >8 categories without a visible scrollbar", () => {
    const many = Array.from({ length: 9 }, (_, i) =>
      cat(`c${i}`, `slug-${i}`, `Category ${i + 1}`, i),
    );
    const { container } = render(<CategoryPillRow categories={many} />);

    const scroller = container.querySelector("div");
    expect(scroller?.className).toContain("overflow-x-auto");
    expect(scroller?.className).toContain("scrollbar-hide");
    expect(screen.getAllByRole("link")).toHaveLength(9);
  });
});