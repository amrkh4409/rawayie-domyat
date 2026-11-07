"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import type { LucideIcon } from "lucide-react";

import { usePathname } from "@/i18n/navigation";

import {
  SITE_NAV,
  STUDIO_NAV,
  isNavActive,
  type NavItemConfig,
  type NavMode,
} from "./nav-config";

export interface ResolvedNavItem {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  mega?: NavItemConfig["mega"];
}

/** Items for the given mode with translated labels + active state. */
export function useNavItems(mode: NavMode): ResolvedNavItem[] {
  const pathname = usePathname();
  const commonT = useTranslations("common");
  const studioT = useTranslations("studio.nav");

  return useMemo(() => {
    const source = mode === "studio" ? STUDIO_NAV : SITE_NAV;
    const t = mode === "studio" ? studioT : commonT;
    return source.map((item) => ({
      key: item.key,
      href: item.href,
      label: t(item.labelKey),
      icon: item.icon,
      active: isNavActive(pathname, item),
      mega: mode === "site" ? item.mega : undefined,
    }));
  }, [mode, pathname, commonT, studioT]);
}

