import type { Locale } from "./enums";

export interface PlaceCategoryTranslationView {
  locale: Locale;
  name: string;
  description: string | null;
}

export interface PlaceCategoryView {
  id: string;
  slug: string;
  icon: string;
  color: string | null;
  parentId: string | null;
  order: number;
  name: string | null;
  description: string | null;
  isFallbackLocale: boolean;
  placeCount: number;
  translations?: PlaceCategoryTranslationView[];
}

export interface PlaceCategoryTranslationInput {
  locale: Locale;
  name: string;
  description?: string;
}

export interface PlaceCategoryAdminView {
  id: string;
  slug: string;
  icon: string;
  color: string | null;
  parentId: string | null;
  order: number;
  translations: {
    locale: Locale;
    name: string;
    description: string | null;
  }[];
  isComplete: boolean;
  placeCount: number;
}

export interface CreatePlaceCategoryBody {
  slug?: string;
  icon: string;
  color?: string;
  parentId?: string | null;
  order?: number;
  translations: PlaceCategoryTranslationInput[];
}

export type UpdatePlaceCategoryBody = Partial<CreatePlaceCategoryBody>;
