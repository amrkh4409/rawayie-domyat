import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMenu,
  createMenuItem,
  deleteMenu,
  deleteMenuItem,
  getAdminMenu,
  getAdminMenus,
  getPublicMenus,
  reorderMenuItems,
  updateMenu,
  updateMenuItem,
} from '@/lib/api/menus';
import type {
  CreateMenuBody,
  CreateMenuItemBody,
  ReorderMenuItemsBody,
  UpdateMenuBody,
  UpdateMenuItemBody,
} from '@/types/api/menu';

export const MENUS_QUERY_KEYS = {
  all: ['menus'] as const,
  public: (locale?: string) => ['menus', 'public', locale] as const,
  admin: () => ['menus', 'admin'] as const,
  adminDetail: (id: string) => ['menus', 'admin', id] as const,
};

export function usePublicMenus(locale?: string) {
  return useQuery({
    queryKey: MENUS_QUERY_KEYS.public(locale),
    queryFn: () => getPublicMenus(locale),
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
}

export function useAdminMenus() {
  return useQuery({
    queryKey: MENUS_QUERY_KEYS.admin(),
    queryFn: () => getAdminMenus(),
  });
}

export function useAdminMenu(id: string) {
  return useQuery({
    queryKey: MENUS_QUERY_KEYS.adminDetail(id),
    queryFn: () => getAdminMenu(id),
    enabled: Boolean(id),
  });
}

export function useCreateMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateMenuBody) => createMenu(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
    },
  });
}

export function useUpdateMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateMenuBody }) =>
      updateMenu(id, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: MENUS_QUERY_KEYS.adminDetail(variables.id),
      });
    },
  });
}

export function useDeleteMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteMenu(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
    },
  });
}

export function useCreateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      menuId,
      body,
    }: {
      menuId: string;
      body: CreateMenuItemBody;
    }) => createMenuItem(menuId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: MENUS_QUERY_KEYS.adminDetail(variables.menuId),
      });
    },
  });
}

export function useUpdateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      menuId,
      itemId,
      body,
    }: {
      menuId: string;
      itemId: string;
      body: UpdateMenuItemBody;
    }) => updateMenuItem(menuId, itemId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: MENUS_QUERY_KEYS.adminDetail(variables.menuId),
      });
    },
  });
}

export function useDeleteMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ menuId, itemId }: { menuId: string; itemId: string }) =>
      deleteMenuItem(menuId, itemId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: MENUS_QUERY_KEYS.adminDetail(variables.menuId),
      });
    },
  });
}

export function useReorderMenuItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      menuId,
      body,
    }: {
      menuId: string;
      body: ReorderMenuItemsBody;
    }) => reorderMenuItems(menuId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: MENUS_QUERY_KEYS.all });
      queryClient.invalidateQueries({
        queryKey: MENUS_QUERY_KEYS.adminDetail(variables.menuId),
      });
    },
  });
}

