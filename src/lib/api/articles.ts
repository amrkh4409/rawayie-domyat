import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";
import type {
  ArticleAdminView,
  ArticleDetailView,
  ArticleFlatView,
  CreateArticleBody,
  MyArticleListParams,
  PublicArticleListParams,
  UpdateArticleBody,
} from "@/types/api/article";

/**
 * Public published feed. NEVER passes locale:'ALL' from public code paths
 * (§39.17) — the type system makes that unrepresentable here.
 */
export async function getArticles(
  params: PublicArticleListParams = {},
): Promise<NormalizedList<ArticleFlatView>> {
  const page = await apiFetch<PaginatedStyleA<ArticleFlatView>>("/articles", {
    query: params as Record<string, string | number | undefined>,
  });

  return normalizeList(page);
}

/**
 * Own articles, any status. The default read is the flat `ArticleFlatView`
 * (locale-resolved title/excerpt — §39.18). Passing `locale: "ALL"` returns
 * the full ADMIN view (translations with content, tagIds, coverImageId,
 * isComplete) for the requester's own articles via `findMine` — the studio
 * editor's data source (studio-only; §39.17/§39.18).
 */
export async function getMyArticles(
  params: MyArticleListParams & { locale: "ALL" },
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleAdminView>>;
export async function getMyArticles(
  params?: MyArticleListParams,
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleFlatView>>;
export async function getMyArticles(
  params: MyArticleListParams = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleFlatView> | NormalizedList<ArticleAdminView>> {
  const page = await apiFetch<PaginatedStyleA<ArticleFlatView | ArticleAdminView>>(
    "/articles/mine",
    { query: params as Record<string, string | number | undefined>, headers: serverHeaders },
  );

  return normalizeList(page) as
    | NormalizedList<ArticleFlatView>
    | NormalizedList<ArticleAdminView>;
}

/**
 * Admin editorial list: EVERY author's articles across all statuses (EDITOR+),
 * via the dedicated `GET /articles/admin` endpoint (closes the ?39.1 gap that
 * forced the admin to fall back on `/articles/mine`). Pass `locale: "ALL"` for
 * the full admin view (translations/tagIds/author) — used on the admin list.
 * Server-side calls must forward the cookie header to authenticate.
 */
export async function getAdminArticles(
  params: MyArticleListParams & { locale: "ALL" },
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleAdminView>>;
export async function getAdminArticles(
  params?: MyArticleListParams,
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleFlatView>>;
export async function getAdminArticles(
  params: MyArticleListParams = {},
  serverHeaders?: Record<string, string>,
): Promise<NormalizedList<ArticleFlatView> | NormalizedList<ArticleAdminView>> {
  const page = await apiFetch<PaginatedStyleA<ArticleFlatView | ArticleAdminView>>(
    "/articles/admin",
    { query: params as Record<string, string | number | undefined>, headers: serverHeaders },
  );

  return normalizeList(page) as
    | NormalizedList<ArticleFlatView>
    | NormalizedList<ArticleAdminView>;
}

/** Increments view count on every call — cache aggressively (§39.7). */
export function getArticleBySlug(slug: string, locale?: PublicArticleListParams["locale"]) {
  return apiFetch<ArticleDetailView>(`/articles/${slug}`, {
    query: locale ? { locale } : undefined,
  });
}

export function createArticle(body: CreateArticleBody) {
  return apiFetch<ArticleAdminView>("/articles", { method: "POST", body });
}

export function updateArticle(id: string, body: UpdateArticleBody) {
  return apiFetch<ArticleAdminView>(`/articles/${id}`, {
    method: "PATCH",
    body,
  });
}

// NOTE: DELETE /articles/:id intentionally NOT wrapped — always 501 (§39.2).
// Archive is the closest available action.

export function submitArticle(id: string) {
  return apiFetch<ArticleAdminView>(`/articles/${id}/submit`, {
    method: "PATCH",
  });
}

export function publishArticle(id: string) {
  return apiFetch<ArticleAdminView>(`/articles/${id}/publish`, {
    method: "PATCH",
  });
}

/** Reason required by backend but never persisted — toast/audit only (§39.3). */
export function rejectArticle(id: string, reason: string) {
  return apiFetch<ArticleAdminView>(`/articles/${id}/reject`, {
    method: "PATCH",
    body: { reason },
  });
}

export function archiveArticle(id: string) {
  return apiFetch<ArticleAdminView>(`/articles/${id}/archive`, {
    method: "PATCH",
  });
}
