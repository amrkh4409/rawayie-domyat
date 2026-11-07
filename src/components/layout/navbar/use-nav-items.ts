"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import {
  BookOpen,
  FileText,
  Home,
  Images,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Tags,
  type LucideIcon,
} from "lucide-react";

import { usePathname } from "@/i18n/navigation";
import { usePublicMenus } from "@/features/menus/hooks/use-menus";
import {
  SITE_NAV,
  STUDIO_NAV,
  isNavActive,
  type NavItemConfig,
  type NavMode,
} from "./nav-config";

export interface ResolvedNavChildItem {
  id: string;
  href: string;
  label: string;
  active: boolean;
  target?: string;
}

export interface ResolvedNavItem {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  mega?: NavItemConfig["mega"];
  children?: ResolvedNavChildItem[];
}

const ICON_MAP: Record<string, LucideIcon> = {
  home: Home,
  articles: BookOpen,
  places: Landmark,
  map: MapIcon,
  dashboard: LayoutDashboard,
  media: Images,
  categories: Tags,
};

/** Items for the given mode with translated labels + active state + dynamic menus. */
export function useNavItems(mode: NavMode): ResolvedNavItem[] {
  const pathname = usePathname();
  const locale = useLocale();
  const commonT = useTranslations("common");
  const studioT = useTranslations("studio.nav");

  // Query dynamic menus for site mode
  const { data: publicMenus } = usePublicMenus(locale);
  const dynamicNavbarMenu = mode === "site" ? publicMenus?.NAVBAR : null;

  return useMemo(() => {
    if (mode === "studio") {
      return STUDIO_NAV.map((item) => ({
        key: item.key,
        href: item.href,
        label: studioT(item.labelKey),
        icon: item.icon,
        active: isNavActive(pathname, item),
      }));
    }

    // Dynamic navbar menu configured and has items
    if (dynamicNavbarMenu && dynamicNavbarMenu.items.length > 0) {
      return dynamicNavbarMenu.items.map((item) => {
        const itemActive =
          isNavActive(pathname, { href: item.url }) ||
          (item.children?.some((child) => isNavActive(pathname, { href: child.url })) ??
            false);

        const iconKey = (item.icon || "").toLowerCase();
        const iconComponent = ICON_MAP[iconKey] || Home;

        return {
          key: item.id,
          href: item.url,
          label: item.label,
          icon: iconComponent,
          active: itemActive,
          mega:
            item.url === "/articles" && (!item.children || item.children.length === 0)
              ? ("categories" as const)
              : undefined,
          children: item.children?.map((child) => ({
            id: child.id,
            href: child.url,
            label: child.label,
            active: isNavActive(pathname, { href: child.url }),
            target: child.target,
          })),
        };
      });
    }

    // Fallback to static default SITE_NAV
    return SITE_NAV.map((item) => ({
      key: item.key,
      href: item.href,
      label: commonT(item.labelKey),
      icon: item.icon,
      active: isNavActive(pathname, item),
      mega: item.mega,
    }));
  }, [mode, pathname, commonT, studioT, dynamicNavbarMenu]);
}
