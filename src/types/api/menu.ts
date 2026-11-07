import type { Locale } from './enums';

export type MenuLocation = 'NAVBAR' | 'FOOTER_PRIMARY' | 'FOOTER_SECONDARY';

export interface MenuItemTranslationView {
  id?: string;
  locale: Locale;
  label: string;
}

export interface MenuItemView {
  id: string;
  menuId: string;
  parentId?: string | null;
  order: number;
  url: string;
  target: string;
  icon?: string | null;
  translations: MenuItemTranslationView[];
  children?: MenuItemView[];
}

export interface MenuView {
  id: string;
  name: string;
  location?: MenuLocation | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  items?: MenuItemView[];
  tree?: MenuItemView[];
  _count?: {
    items: number;
  };
}

export interface LocalizedMenuItem {
  id: string;
  url: string;
  target: string;
  icon?: string | null;
  order: number;
  label: string;
  children: LocalizedMenuItem[];
}

export interface LocalizedMenu {
  id: string;
  name: string;
  location: MenuLocation;
  items: LocalizedMenuItem[];
}

export interface CreateMenuBody {
  name: string;
  location?: MenuLocation | null;
  isPublished?: boolean;
}

export type UpdateMenuBody = Partial<CreateMenuBody>;

export interface CreateMenuItemBody {
  parentId?: string | null;
  url: string;
  target?: string;
  icon?: string | null;
  order?: number;
  translations: {
    locale: Locale;
    label: string;
  }[];
}

export type UpdateMenuItemBody = Partial<CreateMenuItemBody>;

export interface ReorderMenuItemsBody {
  items: {
    id: string;
    order: number;
    parentId?: string | null;
  }[];
}

