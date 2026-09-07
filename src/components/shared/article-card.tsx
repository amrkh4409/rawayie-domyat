import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleFlatView } from "@/types/api/article";
import { ArrowRight, Calendar, Eye } from "lucide-react";
import { BookmarkButton } from "./bookmark-button";

export function ArticleCard({
  article,
  headingLevel = "h3",
  categoryName,
}: {
  article: ArticleFlatView;
  headingLevel?: "h2" | "h3";
  categoryName?: string;
}) {
  const locale = useLocale() as "ar" | "en";
  const t = useTranslations("common");
  const Heading = headingLevel;

  return (
    <article className="group relative flex flex-col h-full rounded-2xl border border-border/70 bg-card/80 backdrop-blur-xs transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 overflow-hidden">
      {/* Cover Image with Category Pill & Bookmark Button */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/40 border-b border-border/40">
        <Image
          src={article.cover?.url ?? "/images/article-fallback.webp"}
          alt={article.cover?.alt ?? article.title ?? ""}
          width={640}
          height={400}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent pointer-events-none" />

        {/* Real category badge if article has category */}
        {categoryName && (
          <span className="absolute top-3 start-3 z-10 inline-flex items-center rounded-full border border-border/60 bg-background/90 px-3 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-md">
            {categoryName}
          </span>
        )}

        {/* Interactive Bookmark Button */}
        <div className="absolute top-3 end-3 z-10">
          <BookmarkButton articleId={article.id} />
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5 sm:p-6">
        {/* Author and Date Meta Row */}
        <div className="flex items-center justify-between gap-2 mb-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 min-w-0">
            <span className="size-6 rounded-md bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 uppercase">
              {article.author.name?.charAt(0) ?? "—"}
            </span>
            <span className="font-semibold text-foreground/85 truncate">
              {article.author.name}
            </span>
          </div>

          {article.publishedAt && (
            <div className="flex items-center gap-1 shrink-0 text-muted-foreground/80">
              <Calendar className="size-3" />
              <time role="time" dateTime={article.publishedAt}>
                {formatDate(article.publishedAt, locale)}
              </time>
            </div>
          )}
        </div>

        {/* Title */}
        <Heading className="text-lg sm:text-xl font-bold font-heading text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2 mb-2">
          {article.title}
        </Heading>

        {/* Excerpt (rendered only if present, strictly no fake text) */}
        {article.excerpt && (
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-5">
            {article.excerpt}
          </p>
        )}

        {/* Card Footer: View Count & Stretched Read Link */}
        <div className="mt-auto pt-4 border-t border-border/50 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <Eye className="size-3.5 text-primary/70" />
            <span>{article.viewCount}</span>
          </span>

          <Link
            href={`/articles/${article.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 transition-colors group/link after:absolute after:inset-0 after:z-0"
          >
            <span>{t("readMore")}</span>
            <ArrowRight className="size-3.5 rtl:rotate-180 transition-transform duration-200 group-hover/link:translate-x-0.5 rtl:group-hover/link:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}