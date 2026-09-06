import type { ArticleStatus, Locale } from "./enums";

/** Resolved cover media on article views (backend §11.6 — §39.15). */
export interface ArticleCover {
  id: string;
  url: string;
  alt: string | null;
}

export interface ArticleFlatView {
  id: string;
  slug: string;
  status: ArticleStatus;
  author: { id: string; name: string };
  categoryId: string | null;
  cover: ArticleCover | null;
  title: string | null;
  excerpt: string | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  viewCount: number;
  isFallbackLocale: boolean;
}

export interface ArticleDetailView extends ArticleFlatView {
  content: string | null;
  readingTimeMinutes: number | null;
}

export interface ArticleTranslationInput {
  locale: Locale;
  title: string;
  excerpt?: string;
  content: string;
  readingTimeMinutes?: number;
}

export interface ArticleAdminView {
  id: string;
  slug: string;
  status: ArticleStatus;
  authorId: string;
  categoryId: string | null;
  coverImageId: string | null;
  cover: ArticleCover | null;
  translations: {
    locale: Locale;
    title: string;
    excerpt: string | null;
    content: string;
    readingTimeMinutes: number | null;
  }[];
  tagIds: string[];
  isComplete: boolean;
  publishedAt: string | null;
  scheduledAt: string | null;
  isFeatured: boolean;
}

export interface CreateArticleBody {
  categoryId?: string;
  coverImageId?: string;
  /** max 10 (backend validation) */
  tagIds?: string[];
  isFeatured?: boolean;
  translations: ArticleTranslationInput[];
}

export type UpdateArticleBody = Partial<CreateArticleBody>;

export interface PublicArticleListParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  /** Backend filters by tag ID, not slug. */
  tagId?: string;
  search?: string;
  sort?: "newest" | "oldest" | "mostViewed";
  /**
   * Content locale — sent lowercase (`ar`/`en`) per backend §9.
   * NEVER 'all' from public code paths (§39.17); admin-only surfaces may
   * opt in explicitly via the dedicated admin param types.
   */
  locale?: Locale;
}

export interface MyArticleListParams {
  page?: number;
  limit?: number;
  /** Accepted by the backend but ignored (?14). */
  search?: string;
  /**
   * 'ALL' returns the full admin view (translations/tagIds/coverImageId) for
   * the requester's OWN articles via `findMine` (?6.3) — the studio
   * editor's data source. Studio-only: never send 'all' from public code
   * paths (?39.17); apiFetch lowercases it to `all` (?9).
   */
  locale?: Locale | "ALL";
}
