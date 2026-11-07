"use client";

import { useLocale, useTranslations } from "next-intl";
import { Anchor, Compass, ExternalLink } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";

import { Link, usePathname } from "@/i18n/navigation";
import { CookieTriggerButton } from "@/features/legal/components/cookie-trigger-button";
import { usePublicMenus } from "@/features/menus/hooks/use-menus";
import type { LocalizedMenuItem } from "@/types/api/menu";
import { ScrollToTopButton } from "./scroll-to-top-button";

function FooterNavLink({
  url,
  label,
  target,
}: {
  url: string;
  label: string;
  target?: string;
}) {
  const isExternal =
    target === "_blank" || url.startsWith("http://") || url.startsWith("https://");

  if (isExternal) {
    return (
      <a
        href={url}
        target={target || "_blank"}
        rel="noreferrer"
        className="text-sm text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
      >
        <span className="size-1 rounded-full bg-primary/40 group-hover:bg-primary transition-colors shrink-0" />
        <span className="truncate">{label}</span>
        <ExternalLink className="size-3 opacity-60 group-hover:opacity-100 shrink-0" />
      </a>
    );
  }

  return (
    <Link
      href={url}
      className="text-sm text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
    >
      <span className="size-1 rounded-full bg-primary/40 group-hover:bg-primary transition-colors shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function MenuItemTree({ items }: { items: LocalizedMenuItem[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-1.5">
          <FooterNavLink
            url={item.url}
            label={item.label}
            target={item.target}
          />
          {item.children && item.children.length > 0 && (
            <ul className="ms-3 flex flex-col gap-1.5 border-s border-border/40 ps-2.5">
              {item.children.map((child: LocalizedMenuItem) => (
                <li key={child.id}>
                  <FooterNavLink
                    url={child.url}
                    label={child.label}
                    target={child.target}
                  />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PublicFooter() {
  const pathname = usePathname();
  const locale = useLocale();
  const siteT = useTranslations("site");
  const t = useTranslations("footer");
  const { data: publicMenus } = usePublicMenus(locale);

  const isMapRoute =
    pathname === "/map" ||
    pathname.startsWith("/map/") ||
    pathname === "/en/map" ||
    pathname.startsWith("/en/map/");

  // Completely remove footer on map screen so map occupies full viewport
  if (isMapRoute) {
    return null;
  }

  const defaultLinks = [
    { href: "/articles", label: t("articles") },
    { href: "/categories", label: t("categories") },
    { href: "/map", label: t("map") },
    { href: "/whats-new", label: t("whatsNew") },
    { href: "/terms", label: t("terms") },
    { href: "/privacy", label: t("privacy") },
  ];

  const primaryMenu = publicMenus?.FOOTER_PRIMARY;
  const secondaryMenu = publicMenus?.FOOTER_SECONDARY;

  const hasPrimary = Boolean(primaryMenu && primaryMenu.items && primaryMenu.items.length > 0);
  const hasSecondary = Boolean(secondaryMenu && secondaryMenu.items && secondaryMenu.items.length > 0);

  // Dynamic grid spanning depending on presence of primary and secondary menus
  const brandColSpan = hasSecondary ? "md:col-span-6" : "md:col-span-8";
  const primaryColSpan = hasSecondary ? "md:col-span-3" : "md:col-span-4";
  const secondaryColSpan = "md:col-span-3";

  // Full editorial footer on all other pages
  return (
    <footer className="relative border-t border-border/80 bg-gradient-to-b from-card/90 via-card to-background text-foreground overflow-hidden">
      {/* Top ambient accent glow line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

      {/* Decorative ambient gradients */}
      <div className="absolute top-0 start-1/4 size-96 rounded-full bg-primary/[0.04] blur-3xl pointer-events-none" />
      <Compass className="size-80 sm:size-96 absolute -bottom-16 -end-16 text-primary/[0.02] dark:text-primary/[0.04] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 relative z-10">
        {/* Top Header */}
        <div className="py-6 sm:py-8 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Anchor className="size-5" />
            </div>
            <div>
              <span className="text-base sm:text-lg font-bold font-heading text-foreground block">
                {siteT("name")}
              </span>
              <span className="text-xs sm:text-sm text-muted-foreground">
                {siteT("tagline")}
              </span>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="py-12 sm:py-16 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Brand & Description */}
          <div className={`${brandColSpan} flex flex-col gap-4`}>
            <Link href="/" className="inline-block w-fit group">
              <div className="flex items-center gap-3">
                <BrandLogo
                  size="md"
                  alt={siteT("name")}
                  className="h-10 w-auto transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            </Link>

            <p className="text-sm text-muted-foreground leading-relaxed max-w-lg">
              {t("description")}
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-2.5 pt-2">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X (Twitter)"
                className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Primary Navigation / Explore Column */}
          <div className={`${primaryColSpan} flex flex-col gap-3`}>
            <h3 className="text-sm font-bold font-heading text-foreground mb-1">
              {hasPrimary ? primaryMenu?.name : t("exploreTitle")}
            </h3>
            {hasPrimary ? (
              <MenuItemTree items={primaryMenu!.items} />
            ) : (
              <ul className="flex flex-col gap-2">
                {defaultLinks.map((link) => (
                  <li key={link.href}>
                    <FooterNavLink url={link.href} label={link.label} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Secondary Footer Menu Column (if published) */}
          {hasSecondary && (
            <div className={`${secondaryColSpan} flex flex-col gap-3`}>
              <h3 className="text-sm font-bold font-heading text-foreground mb-1">
                {secondaryMenu?.name}
              </h3>
              <MenuItemTree items={secondaryMenu!.items} />
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-border/60 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground text-center md:text-start">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-4">
            <p>
              © {new Date().getFullYear()} {siteT("name")}. {t("rights")}
            </p>
            <span className="hidden sm:inline text-border">|</span>
            <span className="inline-flex items-center gap-1 text-muted-foreground/80">
              <Anchor className="size-3 text-primary" />
              <span>{t("craftedIn")}</span>
            </span>
            <span className="hidden sm:inline text-border">|</span>
            <div className="flex items-center gap-3">
              <Link href="/terms" className="hover:text-primary transition-colors">
                {t("terms")}
              </Link>
              <span>•</span>
              <Link href="/privacy" className="hover:text-primary transition-colors">
                {t("privacy")}
              </Link>
              <span>•</span>
              <CookieTriggerButton variant="link" label={t("cookieSettings")} />
            </div>
          </div>

          <ScrollToTopButton label={t("backToTop")} />
        </div>
      </div>
    </footer>
  );
}