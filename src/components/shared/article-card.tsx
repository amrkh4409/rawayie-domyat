import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleFlatView } from "@/types/api/article";

/**
 * §30/§39.15 — the public ArticleFlatView carries no resolved cover URL, so
 * every public card uses the site-default fallback image. Do NOT build an
 * N+1 GET /media/:id lookup here; that's a backend-shape problem (§39.15).
 */
export function ArticleCard({
  article,
  headingLevel = "h3",
}: {
  article: ArticleFlatView;
  headingLevel?: "h2" | "h3";
}) {
  const locale = useLocale() as "ar" | "en";
  const Heading = headingLevel;

  return (
    <Link href={`/articles/${article.slug}`} className="group block">
      <div className="aspect-video overflow-hidden rounded-md bg-muted">
        <Image
          src="/images/article-fallback.webp"
          alt={article.title ?? ""}
          width={480}
          height={270}
          className="size-full object-cover transition-transform group-hover:scale-[1.02]"
        />
      </div>
      <Heading className="mt-3 line-clamp-2 font-semibold text-foreground group-hover:text-primary">
        {article.title}
      </Heading>
      {article.excerpt && (
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {article.excerpt}
        </p>
      )}
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span>{article.author.name}</span>
        {article.publishedAt && (
          <>
            <span aria-hidden>·</span>
            <time dateTime={article.publishedAt}>
              {formatDate(article.publishedAt, locale)}
            </time>
          </>
        )}
      </div>
    </Link>
  );
}