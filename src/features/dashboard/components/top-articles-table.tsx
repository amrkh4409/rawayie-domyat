import { getTranslations } from "next-intl/server";
import {
  Bookmark,
  Eye,
  ExternalLink,
  Flame,
  Medal,
  TrendingUp,
} from "lucide-react";

import { getTopArticles } from "@/lib/api/dashboard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import type { TopArticleItem } from "@/types/api/dashboard";

export async function TopArticlesTable({
  serverHeaders,
}: {
  serverHeaders?: Record<string, string>;
} = {}) {
  const t = await getTranslations("admin.dashboard");

  let headers = serverHeaders;
  if (!headers) {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();
      headers = { cookie: cookieStore.toString() };
    } catch {
      // Outside request scope or unit tests
    }
  }

  let articles: TopArticleItem[] = [];
  try {
    articles = await getTopArticles({ limit: 5 }, headers);
  } catch {
    // Fallback if session expired or network error occurs
  }

  if (articles.length === 0) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
        <EmptyState
          title={t("topArticles")}
          description={t("topArticlesEmptyDescription")}
        />
      </div>
    );
  }

  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return {
          bg: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
          icon: <Flame className="size-3 text-amber-600 dark:text-amber-400 fill-amber-500/40" />,
          label: "#1",
        };
      case 1:
        return {
          bg: "bg-slate-400/15 text-slate-700 dark:text-slate-300 border-slate-400/30",
          icon: <Medal className="size-3 text-slate-500" />,
          label: "#2",
        };
      case 2:
        return {
          bg: "bg-amber-700/15 text-amber-800 dark:text-amber-300 border-amber-700/30",
          icon: <Medal className="size-3 text-amber-700" />,
          label: "#3",
        };
      default:
        return {
          bg: "bg-muted/70 text-muted-foreground border-border/60",
          icon: null,
          label: `#${index + 1}`,
        };
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/60 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/70 px-5 py-4 bg-muted/20">
        <div>
          <h2 className="text-base sm:text-lg font-bold font-heading text-foreground flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            <span>{t("topArticles")}</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("topArticlesSubtitle")}
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground bg-background/80 px-2.5 py-1 rounded-full border border-border/50 self-start sm:self-auto">
          {t("topArticlesCount", { count: articles.length })}
        </span>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-border/70 bg-muted/30">
              <TableHead className="w-12 text-center text-xs font-bold text-muted-foreground">#</TableHead>
              <TableHead className="text-xs font-bold text-muted-foreground">{t("topArticles")}</TableHead>
              <TableHead className="w-28 text-center text-xs font-bold text-muted-foreground">{t("views")}</TableHead>
              <TableHead className="w-28 text-center text-xs font-bold text-muted-foreground">{t("bookmarks")}</TableHead>
              <TableHead className="w-20 text-center text-xs font-bold text-muted-foreground">
                <span className="sr-only">{t("viewArticle")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {articles.map((a, index) => {
              const rank = getRankBadge(index);
              return (
                <TableRow
                  key={a.id}
                  className="hover:bg-accent/40 border-border/50 transition-colors group"
                >
                  <TableCell className="text-center font-bold">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center gap-1 size-6 sm:size-7 rounded-lg text-xs font-extrabold border mx-auto",
                        rank.bg,
                      )}
                    >
                      {rank.icon}
                      <span>{rank.label}</span>
                    </span>
                  </TableCell>

                  <TableCell className="font-medium">
                    <Link
                      href={`/articles/${a.slug}`}
                      className="group-hover:text-primary transition-colors font-bold text-xs sm:text-sm text-foreground line-clamp-1"
                    >
                      {a.title}
                    </Link>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground group-hover:text-foreground">
                      <Eye className="size-3.5 text-sky-500" />
                      <span>{a.viewCount}</span>
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground group-hover:text-foreground">
                      <Bookmark className="size-3.5 text-amber-500" />
                      <span>{a.bookmarkCount}</span>
                    </span>
                  </TableCell>

                  <TableCell className="text-center">
                    <Link
                      href={`/articles/${a.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center size-8 rounded-lg hover:bg-primary/10 hover:text-primary text-muted-foreground transition-colors"
                      title={t("viewArticle")}
                    >
                      <ExternalLink className="size-3.5" />
                      <span className="sr-only">{t("viewArticle")}</span>
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}