import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";

import { ArticleEditorForm } from "@/features/articles/components/article-editor-form";
import { getAdminArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { getTags } from "@/lib/api/tags";
import type { Locale } from "@/types/api/enums";

/**
 * §39.1: reviews ANY author's article (not just the reviewer's own) via the
 * dedicated `GET /articles/admin` endpoint. We fetch the flat view (locale-
 * resolved title + author name for the review metadata) and the `locale: "ALL"`
 * view (full admin view incl. tagIds/translations for the editor form).
 */
const ADMIN_ARTICLES_FIND_PAGE = 100;

export default async function AdminArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const cookieStore = await cookies();
  const apiLocale: Locale = locale === "en" ? "EN" : "AR";

  let list, adminList;
  try {
    [list, adminList] = await Promise.all([
      // Flat view — header title + author name.
      getAdminArticles(
        { limit: ADMIN_ARTICLES_FIND_PAGE },
        { cookie: cookieStore.toString() },
      ),
      // ALL view — full admin article for the editor form.
      getAdminArticles(
        { limit: ADMIN_ARTICLES_FIND_PAGE, locale: "ALL" },
        { cookie: cookieStore.toString() },
      ),
    ]);
  } catch (err) {
    const isAuthError =
      (err && typeof err === "object" && "statusCode" in err && (err as { statusCode: number }).statusCode === 401) ||
      (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "SessionExpiredError");
    if (isAuthError) {
      redirect({
        href: { pathname: "/login", query: { next: `/admin/articles/${id}` } },
        locale,
      });
    }
    throw err;
  }

  const article = adminList.items.find((a) => a.id === id);
  if (!article) notFound();
  const meta = list.items.find((a) => a.id === id);

  const [categories, existingTags] = await Promise.all([
    getCategories({ locale: apiLocale, limit: 50 }),
    getTags({ limit: 50 }),
  ]);
  const initialTags = existingTags.items.filter((tag) =>
    article.tagIds.includes(tag.id),
  );

  return (
    <ArticleEditorForm
      article={article}
      authorName={meta?.author?.name ?? "محرر المنصة"}
      categories={categories.items}
      initialTags={initialTags}
      showWorkflowActions={true}
      isAdminReview={true}
    />
  );
}
