import { apiFetch } from '@/lib/api/client';
import type {
  CreateMenuBody,
  CreateMenuItemBody,
  LocalizedMenu,
  MenuItemView,
  MenuView,
  ReorderMenuItemsBody,
  UpdateMenuBody,
  UpdateMenuItemBody,
} from '@/types/api/menu';

/**
 * Fetch all published menus grouped by location (NAVBAR, FOOTER_PRIMARY, FOOTER_SECONDARY)
 */
export async function getPublicMenus(
  locale?: string,
  serverHeaders?: Record<string, string>,
): Promise<Record<string, LocalizedMenu | null>> {
  return apiFetch<Record<string, LocalizedMenu | null>>('/menus/public', {
    query: locale ? { locale: locale.toUpperCase() } : undefined,
    headers: serverHeaders,
  });
}

/**
 * Fetch single published menu by location
 */
export async function getPublicMenuByLocation(
  location: string,
  locale?: string,
  serverHeaders?: Record<string, string>,
): Promise<LocalizedMenu | null> {
  return apiFetch<LocalizedMenu | null>(`/menus/location/${location}`, {
    query: locale ? { locale: locale.toUpperCase() } : undefined,
    headers: serverHeaders,
  });
}

/**
 * List all menus for Admin Dashboard
 */
export function getAdminMenus(): Promise<MenuView[]> {
  return apiFetch<MenuView[]>('/menus');
}

/**
 * Get single menu details with items tree for Admin
 */
export function getAdminMenu(id: string): Promise<MenuView> {
  return apiFetch<MenuView>(`/menus/${id}`);
}

/**
 * Create a new menu
 */
export function createMenu(body: CreateMenuBody): Promise<MenuView> {
  return apiFetch<MenuView>('/menus', {
    method: 'POST',
    body,
  });
}

/**
 * Update an existing menu
 */
export function updateMenu(id: string, body: UpdateMenuBody): Promise<MenuView> {
  return apiFetch<MenuView>(`/menus/${id}`, {
    method: 'PATCH',
    body,
  });
}

/**
 * Delete a menu
 */
export function deleteMenu(id: string): Promise<void> {
  return apiFetch<void>(`/menus/${id}`, {
    method: 'DELETE',
  });
}

/**
 * Add a menu item or sub-item
 */
export function createMenuItem(
  menuId: string,
  body: CreateMenuItemBody,
): Promise<MenuItemView> {
  return apiFetch<MenuItemView>(`/menus/${menuId}/items`, {
    method: 'POST',
    body,
  });
}

/**
 * Update a menu item
 */
export function updateMenuItem(
  menuId: string,
  itemId: string,
  body: UpdateMenuItemBody,
): Promise<MenuItemView> {
  return apiFetch<MenuItemView>(`/menus/${menuId}/items/${itemId}`, {
    method: 'PATCH',
    body,
  });
}

/**
 * Delete a menu item
 */
export function deleteMenuItem(menuId: string, itemId: string): Promise<void> {
  return apiFetch<void>(`/menus/${menuId}/items/${itemId}`, {
    method: 'DELETE',
  });
}

/**
 * Reorder menu items
 */
export function reorderMenuItems(
  menuId: string,
  body: ReorderMenuItemsBody,
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/menus/${menuId}/items/reorder`, {
    method: 'PATCH',
    body,
  });
}

