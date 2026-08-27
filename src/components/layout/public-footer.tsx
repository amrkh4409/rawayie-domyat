import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

/**
 * §18 Footer — static nav + site identity. Category-driven footer nav can be
 * added when the homepage's data flow is in place; this stays dependency-free.
 */
export async function PublicFooter() {
  const siteT = await getTranslations("site");
  const t = await getTranslations("common.nav");

  const links = [
    { href: "/", label: t("home") },
    { href: "/articles", label: t("articles") },
    { href: "/categories", label: t("categories") },
    { href: "/search", label: t("search") },
  ] as const;

  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="font-heading text-lg font-bold">{siteT("name")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {siteT("tagline")}
          </p>
        </div>

        <nav aria-label={siteT("name")} className="flex flex-col gap-2 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {siteT("name")}
        </p>
      </div>
    </footer>
  );
}