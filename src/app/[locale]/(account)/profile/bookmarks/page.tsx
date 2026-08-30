import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Bookmark, BookOpen, Clock } from "lucide-react";

import { getBookmarks } from "@/lib/api/bookmarks";
import { formatDate } from "@/lib/utils/format-date";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { Link } from "@/i18n/navigation";
import { BookmarkRowActions } from "@/features/bookmarks/components/bookmark-row-actions";

const PAGE_SIZE = 10;

function resolvePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export async function generateMetadata() {
  const t = await getTranslations("account.bookmarks");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("account.bookmarks");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("NEXT_LOCALE")?.value || "ar") as "ar" | "en";

  let result: Awaited<ReturnType<typeof getBookmarks>> | null = null;
  try {
    result = await getBookmarks(
      { page: resolvePage(sp.page), limit: PAGE_SIZE },
      { cookie: cookieStore.toString() },
    );
  } catch {
    result = null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeInUp className="flex flex-col gap-2 pb-2 border-b border-border/40">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Bookmark className="size-5" />
          </div>
          <span>{t("title")}</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">{t("description")}</p>
      </FadeInUp>

      {result === null ? (
        <FadeInUp>
          <EmptyState
            icon={Bookmark}
            title={t("loadError")}
            description={t("description")}
            action={
              <Link
                href="/articles"
                className={buttonVariants({ className: "rounded-full px-6" })}
              >
                {t("browseArticles")}
              </Link>
            }
          />
        </FadeInUp>
      ) : result.items.length === 0 ? (
        <FadeInUp>
          <EmptyState
            icon={Bookmark}
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Link
                href="/articles"
                className={buttonVariants({ className: "rounded-full px-6 font-semibold" })}
              >
                {t("browseArticles")}
              </Link>
            }
          />
        </FadeInUp>
      ) : (
        <div className="space-y-4">
          <StaggerContainer
            selector=".bookmark-row"
            className="grid grid-cols-1 gap-3"
            stagger={0.05}
          >
            {result.items.map((bookmark) => (
              <div
                key={bookmark.id}
                className="bookmark-row opacity-0 bg-card/70 border border-border/50 rounded-2xl hover:border-primary/30 hover:bg-card hover:shadow-xs transition-all duration-200"
              >
                <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
                  <Link
                    href={`/articles/${bookmark.article.slug}`}
                    className="min-w-0 flex-1 group"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="size-10 shrink-0 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
                        <BookOpen className="size-4.5" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <h2 className="line-clamp-1 text-sm sm:text-base font-bold text-foreground transition-colors group-hover:text-primary leading-snug">
                          {bookmark.article.title || "…"}
                        </h2>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="size-3 text-muted-foreground" />
                          <span>{t("addedOn")} {formatDate(bookmark.createdAt, locale)}</span>
                        </div>
                      </div>
                    </div>
                  </Link>

                  <div className="shrink-0">
                    <BookmarkRowActions bookmarkId={bookmark.id} />
                  </div>
                </div>
              </div>
            ))}
          </StaggerContainer>

          <FadeInUp className="pt-2">
            {result.totalPages && result.totalPages > 1 ? (
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
              />
            ) : null}
          </FadeInUp>
        </div>
      )}
    </div>
  );
}
