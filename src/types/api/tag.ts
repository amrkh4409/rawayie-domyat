import type { Locale } from "./enums";

export interface TagView {
  id: string;
  slug: string;
  name: string;
  isFallbackLocale: boolean;
}

export interface TagAdminView {
  id: string;
  slug: string;
  translations: { locale: Locale; name: string }[];
  isComplete: boolean;
}

/** Slug is auto-derived server-side — never send one. */
export interface CreateTagBody {
  translations: { locale: Locale; name: string }[];
}
