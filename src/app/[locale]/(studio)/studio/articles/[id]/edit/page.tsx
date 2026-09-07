import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";

import { ArticleEditorForm } from "@/features/articles/components/article-editor-form";
import { getMyArticles } from "@/lib/api/articles";
import { getCategories } from "@/lib/api/categories";
import { getTags } from "@/lib/api/tags";
import type { Locale } from "@/types/api/enums";

/**
 * §35 fallback, revised (§39.18): no single-article by-id read exists for an
 * owner (`/articles/mine/:id` 404, `/articles/:id` is slug-based and
 * PUBLISHED-only, `/admin/articles[/id]` is unregistered), BUT `findMine`
 * with `?locale=all` returns the FULL ArticleAdminView (translations with
 * content, tagIds, coverImageId, isComplete) for the requester's own articles
 * — verified live. So we fetch the owner's whole list in admin view and find
 * the id; the scalability caveat (list cap) is flagged in §39.18. The
 * (studio) layout already gates AUTHOR+, and a non-owned id falls through to
 * `notFound()` here; the backend's own PATCH ownership check is the second
 * line of defense.
 */
const MY_ARTICLES_FIND_PAGE = 100;

export default async function ArticleEditPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const cookieStore = await cookies();

  let list;
  try {
    list = await getMyArticles(
      { limit: MY_ARTICLES_FIND_PAGE, locale: "ALL" },
      { cookie: cookieStore.toString() },
    );
  } catch (err) {
    const isAuthError =
      (err && typeof err === "object" && "statusCode" in err && (err as { statusCode: number }).statusCode === 401) ||
      (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "SessionExpiredError");
    if (isAuthError) {
      redirect({
        href: { pathname: "/login", query: { next: `/studio/articles/${id}/edit` } },
        locale,
      });
    }
    throw err;
  }
  const article = list.items.find((a) => a.id === id);
  if (!article) notFound();

  const apiLocale: Locale = locale === "en" ? "EN" : "AR";
  const [categories, existingTags] = await Promise.all([
    getCategories({ locale: apiLocale, limit: 50 }),
    getTags({ limit: 50 }),
  ]);
  const initialTags = existingTags.items.filter((tag) => article.tagIds.includes(tag.id));

  return (
    <ArticleEditorForm
      article={article}
      categories={categories.items}
      initialTags={initialTags}
    />
  );
}