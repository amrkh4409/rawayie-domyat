import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  CategoryAdminView,
  CategoryDetailView,
  CategoryView,
  CreateCategoryBody,
  UpdateCategoryBody,
} from "@/types/api/category";
import type { Locale } from "@/types/api/enums";
import type {
  NormalizedList,
  PaginatedStyleB,
} from "@/types/api/envelopes";

/**
 * Flat Style-B page — build the tree client-side via buildCategoryTree()
 * (§39.8). Items never include nested children.
 */
export async function getCategories(
  params: { locale?: Locale; page?: number; limit?: number } = {},
): Promise<NormalizedList<CategoryView>> {
  const page = await apiFetch<PaginatedStyleB<CategoryView>>("/categories", {
    query: params as Record<string, string | number | undefined>,
  });

  return normalizeList(page);
}

export function getCategoryBySlug(slug: string, locale?: Locale) {
  return apiFetch<CategoryDetailView>(`/categories/${slug}`, {
    query: locale ? { locale } : undefined,
  });
}

/**
 * Admin list: every category with ALL translations (`?locale=all`), for the
 * category admin edit dialog which must pre-fill both the AR and EN name/
 * description. Returns `CategoryAdminView` (translations[]) instead of the
 * flat, locale-resolved `CategoryView` of `getCategories`.
 */
export async function getAdminCategories(
  params: { page?: number; limit?: number } = {},
): Promise<NormalizedList<CategoryAdminView>> {
  const page = await apiFetch<PaginatedStyleB<CategoryAdminView>>("/categories", {
    query: { ...params, locale: "ALL" },
  });

  return normalizeList(page);
}

export function createCategory(body: CreateCategoryBody) {
  return apiFetch<CategoryAdminView>("/categories", { method: "POST", body });
}

export function updateCategory(id: string, body: UpdateCategoryBody) {
  return apiFetch<CategoryAdminView>(`/categories/${id}`, {
    method: "PATCH",
    body,
  });
}

export function deleteCategory(id: string) {
  return apiFetch<void>(`/categories/${id}`, { method: "DELETE" });
}
