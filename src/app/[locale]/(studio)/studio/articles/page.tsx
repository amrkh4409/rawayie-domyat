import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { CalendarDays, Eye, ArrowLeftRight, FileText } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/shared/status-badge";
import { Link } from "@/i18n/navigation";
import { getMyArticles } from "@/lib/api/articles";
import { StaggerContainer, FadeInUp } from "@/components/shared/gsap-animations";
import { formatDate } from "@/lib/utils/format-date";

const PAGE_SIZE = 10;

function resolvePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/**
 * Modernized M6 Author Studio dashboard.
 */
export default async function MyArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("studio.myArticles");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("NEXT_LOCALE")?.value || "ar") as "ar" | "en";

  const result = await getMyArticles(
    { page: resolvePage(sp.page), limit: PAGE_SIZE },
    { cookie: cookieStore.toString() },
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <FadeInUp className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight bg-linear-to-tr from-primary to-primary/60 bg-clip-text text-transparent">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("welcome")}
          </p>
        </div>
        <Link 
          href="/studio/articles/new" 
          className={buttonVariants({ variant: "default", className: "rounded-full px-6 font-bold cursor-pointer" })}
        >
          {t("newArticle")}
        </Link>
      </FadeInUp>

      {result.items.length === 0 ? (
        <FadeInUp>
          <EmptyState
            title={t("empty.title")}
            description={t("emptyDescription")}
            icon={FileText}
            action={
              <Link href="/studio/articles/new" className={buttonVariants({ className: "rounded-full cursor-pointer" })}>
                {t("empty.action")}
              </Link>
            }
          />
        </FadeInUp>
      ) : (
        <div className="space-y-4">
          <StaggerContainer 
            selector=".article-row" 
            className="grid grid-cols-1 gap-3"
            stagger={0.08}
          >
            {result.items.map((article) => (
              <div
                key={article.id}
                className="article-row opacity-0 bg-card border border-border/50 rounded-2xl hover:border-primary/20 hover:shadow-xs transition-all duration-200"
              >
                <Link
                  href={`/studio/articles/${article.id}/edit`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6"
                >
                  <div className="space-y-2 flex-1">
                    <h2 className="text-lg font-bold text-foreground hover:text-primary transition-colors line-clamp-1 leading-snug">
                      {article.title ?? t("untitled")}
                    </h2>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays size={14} className="text-primary/60" />
                        <span>{formatDate(article.publishedAt || article.scheduledAt || new Date().toISOString(), locale)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Eye size={14} className="text-primary/60" />
                        <span>{t("viewCount", { count: article.viewCount || 0 })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                    <StatusBadge status={article.status} domain="article" />
                    
                    <div className="h-8 w-8 rounded-full bg-accent/40 flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                      <ArrowLeftRight size={14} className="rtl:rotate-180" />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </StaggerContainer>

          {result.totalPages && result.totalPages > 1 && (
            <FadeInUp className="pt-4 flex justify-center">
              <Pagination page={result.page} totalPages={result.totalPages} />
            </FadeInUp>
          )}
        </div>
      )}
    </div>
  );
}