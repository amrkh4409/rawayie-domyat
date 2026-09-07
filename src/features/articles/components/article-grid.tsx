import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ArticleCard } from "@/components/shared/article-card";
import { EmptyState } from "@/components/shared/empty-state";
import type { ArticleFlatView } from "@/types/api/article";
import type { CategoryView } from "@/types/api/category";

/**
 * Responsive article grid (1 → 2 → 3 cols) for editorial browsing.
 * Resolves live category names when categories are provided.
 */
export function ArticleGrid({
  articles,
  emptyTitle,
  emptyDescription,
  emptyAction,
  emptyIcon,
  headingLevel = "h3",
  categories,
}: {
  articles: ArticleFlatView[];
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  emptyIcon?: LucideIcon;
  headingLevel?: "h2" | "h3";
  categories?: CategoryView[];
}) {
  if (articles.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        icon={emptyIcon}
      />
    );
  }

  const categoryMap = categories
    ? new Map(categories.map((c) => [c.id, c.name]))
    : undefined;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
      {articles.map((a) => (
        <ArticleCard
          key={a.id}
          article={a}
          headingLevel={headingLevel}
          categoryName={a.categoryId && categoryMap ? categoryMap.get(a.categoryId) : undefined}
        />
      ))}
    </div>
  );
}