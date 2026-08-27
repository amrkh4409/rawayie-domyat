import { ArticleCard } from "@/components/shared/article-card";
import { EmptyState } from "@/components/shared/empty-state";
import type { ArticleFlatView } from "@/types/api/article";

/**
 * Responsive article grid (1 → 2 → 3 cols). Empty state is caller-supplied
 * copy so each section can localize/contextualize ("no featured articles
 * yet" vs "no search results"), matching §18's section-level empty states.
 */
export function ArticleGrid({
  articles,
  emptyTitle,
  headingLevel = "h3",
}: {
  articles: ArticleFlatView[];
  emptyTitle: string;
  headingLevel?: "h2" | "h3";
}) {
  if (articles.length === 0) return <EmptyState title={emptyTitle} />;

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((a) => (
        <ArticleCard key={a.id} article={a} headingLevel={headingLevel} />
      ))}
    </div>
  );
}