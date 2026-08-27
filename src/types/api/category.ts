import type { Locale } from "./enums";

export interface CategoryView {
  id: string;
  slug: string;
  parentId: string | null;
  order: number;
  name: string;
  description: string | null;
  isFallbackLocale: boolean;
}

export interface CategoryDetailView extends CategoryView {
  articleCount: number;
}

export interface CategoryTranslationInput {
  locale: Locale;
  name: string;
  description?: string;
}

export interface CategoryAdminView {
  id: string;
  slug: string;
  parentId: string | null;
  order: number;
  translations: {
    locale: Locale;
    name: string;
    description: string | null;
  }[];
  isComplete: boolean;
}

/**
 * `slug` is IGNORED on create (service always auto-derives it from the EN
 * name, §10.4) — kept optional for callers that pass it; only PATCH can set it.
 */
export interface CreateCategoryBody {
  slug?: string;
  parentId?: string | null;
  order?: number;
  translations: CategoryTranslationInput[];
}

/** On update, `slug` IS honored (409 on collision). */
export type UpdateCategoryBody = Partial<Omit<CreateCategoryBody, "slug">> & {
  slug?: string;
};
