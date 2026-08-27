import { Link } from "@/i18n/navigation";
import type { ArticleFlatView } from "@/types/api/article";

/**
 * Ranked, dense rows for the "Most Read" section — deliberately no
 * image/animation per plan §18 ("dense list, avoid motion overload").
 */
export function ArticleListCompact({
  articles,
}: {
  articles: ArticleFlatView[];
}) {
  return (
    <ol className="divide-y divide-border">
      {articles.map((a, i) => (
        <li key={a.id} className="flex items-center gap-4 py-3">
          <span className="w-6 text-lg font-bold text-muted-foreground">
            {i + 1}
          </span>
          <Link
            href={`/articles/${a.slug}`}
            className="line-clamp-1 font-medium hover:text-primary"
          >
            {a.title}
          </Link>
          <span className="ms-auto text-xs text-muted-foreground">
            {a.viewCount}
          </span>
        </li>
      ))}
    </ol>
  );
}