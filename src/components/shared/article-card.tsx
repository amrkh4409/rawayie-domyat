import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleFlatView } from "@/types/api/article";
import { Calendar, Eye } from "lucide-react";
import { BookmarkButton } from "./bookmark-button";

/**
 * §30 — ArticleFlatView now carries a server-resolved `cover: { id, url, alt }`
 * (backend §11.6; §39.15 resolved). Render `cover.url` verbatim and fall back
 * to the site-default image when it's null. Never N+1 `GET /media/:id` here —
 * the URL is already resolved by the API.
 */
export function ArticleCard({
  article,
  headingLevel = "h3",
}: {
  article: ArticleFlatView;
  headingLevel?: "h2" | "h3";
}) {
  const locale = useLocale() as "ar" | "en";
  const t = useTranslations("common");
  const Heading = headingLevel;

  return (
    <div className="group bg-card border border-border/40 hover:border-primary/30 rounded-2xl p-6 sm:p-8 transition-all duration-300 hover:shadow-lg flex flex-col sm:flex-row gap-6 items-start relative overflow-hidden">
      {/* Cover Image */}
      <div className="w-full sm:w-48 h-32 bg-accent/20 rounded-xl shrink-0 overflow-hidden relative border border-border/40">
        <Image
          src={article.cover?.url ?? "/images/article-fallback.webp"}
          alt={article.cover?.alt ?? article.title ?? ""}
          width={480}
          height={270}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      <div className="flex-1 flex flex-col h-full w-full">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
              {article.author.name}
            </span>
            <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground/60">
              <span className="flex items-center gap-1">
                <Eye size={12} className="text-primary/40" />
                {article.viewCount}
              </span>
            </div>
          </div>
          {article.publishedAt && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground italic">
              <Calendar size={12} />
              <time role="time" dateTime={article.publishedAt}>
                {formatDate(article.publishedAt, locale)}
              </time>
            </div>
          )}
          <BookmarkButton articleId={article.id} />
        </div>

        <Heading className="text-xl sm:text-2xl font-bold mb-3 group-hover:text-primary transition-colors leading-tight">
          {article.title}
        </Heading>

        {article.excerpt && (
          <p className="text-muted-foreground text-sm line-clamp-2 mb-6">
            {article.excerpt}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between w-full">
          <Link
            href={`/articles/${article.slug}`}
            className="inline-flex items-center justify-center text-sm font-medium border border-primary/20 hover:border-primary bg-background hover:bg-primary hover:text-primary-foreground rounded-full h-9 px-6 transition-all duration-300"
          >
            {t("readMore")}
          </Link>

          <div className="flex sm:hidden items-center gap-1.5 text-xs text-muted-foreground/60">
            <Eye size={14} className="text-primary/40" />
            <span>{article.viewCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}