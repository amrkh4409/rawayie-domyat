export const locales = ["ar", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ar";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export type Direction = "rtl" | "ltr";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function dirFor(locale: Locale): Direction {
  return locale === "ar" ? "rtl" : "ltr";
}

export function stripLocalePath(path: string): string {
  for (const locale of locales) {
    if (path === `/${locale}`) return "/";
    if (path.startsWith(`/${locale}/`)) return path.slice(locale.length + 1);
  }
  return path;
}

export function localePath(path: string, locale: Locale): string {
  const stripped = stripLocalePath(path);
  const suffix = stripped === "/" ? "" : stripped;
  return `/${locale}${suffix}`;
}
