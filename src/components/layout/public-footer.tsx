"use client";

import { useLocale, useTranslations } from "next-intl";
import { Anchor, Compass, ExternalLink } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";

import { Link, usePathname } from "@/i18n/navigation";
import { CookieTriggerButton } from "@/features/legal/components/cookie-trigger-button";
import { usePublicMenus } from "@/features/menus/hooks/use-menus";
import { usePublicSettings } from "@/features/settings/hooks/use-settings";
import { PlatformIcon } from "@/features/settings/components/platform-icons";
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
  const { data: publicSettings } = usePublicSettings();

  const primaryCommunity =
    publicSettings?.communityGroups?.find((g) => g.isPrimary) ??
    publicSettings?.communityGroups?.[0];
  const activeSocials =
    publicSettings?.socialLinks?.filter((l) => l.isActive && l.url) ?? [];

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

            {/* Primary Community Group Pill */}
            {primaryCommunity && (
              <div className="pt-2">
                <a
                  href={primaryCommunity.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary hover:border-primary/50 transition-all text-xs font-bold group"
                >
                  <PlatformIcon
                    platform={primaryCommunity.platform}
                    className="size-4 shrink-0 text-primary"
                  />
                  <span>{t("joinCommunityGroup")}</span>
                  <ExternalLink className="size-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                </a>
              </div>
            )}

            {/* Social Links */}
            <div className="flex items-center gap-2.5 pt-1 flex-wrap">
              {activeSocials.length > 0 ? (
                activeSocials.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={link.platform}
                    className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    <PlatformIcon platform={link.platform} className="size-4" />
                  </a>
                ))
              ) : (
                <>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    <PlatformIcon platform="FACEBOOK" className="size-4" />
                  </a>
                  <a
                    href="https://x.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="X (Twitter)"
                    className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    <PlatformIcon platform="X" className="size-4" />
                  </a>
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="size-9 rounded-xl border border-border/70 bg-card/80 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    <PlatformIcon platform="INSTAGRAM" className="size-4" />
                  </a>
                </>
              )}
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