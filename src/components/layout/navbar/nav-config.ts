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

/**
 * Single source of truth for every non-admin navbar (public, account, studio).
 * Variants only own presentation + motion — items, labels and active-route
 * logic live here so all three looks stay one consistent pattern.
 */

export type NavMode = "site" | "studio";
export type NavbarVariant = "capsule" | "editorial" | "minimal";

export const NAVBAR_VARIANTS: readonly NavbarVariant[] = [
  "capsule",
  "editorial",
  "minimal",
] as const;

export interface NavItemConfig {
  key: string;
  href: string;
  /** Translation key relative to its namespace (`common` or `studio.nav`). */
  labelKey: string;
  icon: LucideIcon;
  /** Renders the categories mega-menu instead of a plain link. */
  mega?: "categories";
  /** Only `href` itself counts as active (not its children). */
  exact?: boolean;
  /** Extra path that must NOT count as active (e.g. `/studio/articles/new`). */
  excludes?: string[];
}

export const SITE_NAV: NavItemConfig[] = [
  { key: "home", href: "/", labelKey: "nav.home", icon: Home, exact: true },
  {
    key: "articles",
    href: "/articles",
    labelKey: "nav.articles",
    icon: BookOpen,
    mega: "categories",
  },
  { key: "places", href: "/places", labelKey: "nav.placesShort", icon: Landmark },
  { key: "map", href: "/map", labelKey: "nav.map", icon: MapIcon },
];

export const STUDIO_NAV: NavItemConfig[] = [
  {
    key: "overview",
    href: "/studio",
    labelKey: "overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    key: "articles",
    href: "/studio/articles",
    labelKey: "articles",
    icon: FileText,
    excludes: ["/studio/articles/new"],
  },
  { key: "places", href: "/studio/places", labelKey: "places", icon: MapPin },
  {
    key: "placeCategories",
    href: "/studio/place-categories",
    labelKey: "placeCategories",
    icon: Tags,
  },
  { key: "media", href: "/studio/media", labelKey: "media", icon: Images },
];

/** Whether `pathname` (locale-less, from next-intl) matches a nav item. */
export function isNavActive(
  pathname: string,
  item: Pick<NavItemConfig, "href" | "exact" | "excludes">,
): boolean {
  const path = normalize(pathname);
  const href = normalize(item.href);

  if (item.excludes?.some((ex) => path === ex || path.startsWith(ex + "/"))) {
    return false;
  }
  if (item.exact || href === "/") return path === href;
  return path === href || path.startsWith(href + "/");
}

function normalize(path: string): string {
  if (!path) return "/";
  const clean = path.split(/[?#]/)[0] ?? "/";
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
}

export function isNavbarVariant(value: unknown): value is NavbarVariant {
  return (
    typeof value === "string" &&
    (NAVBAR_VARIANTS as readonly string[]).includes(value)
  );
}

