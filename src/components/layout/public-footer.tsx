import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Anchor, Compass } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { CookieTriggerButton } from "@/features/legal/components/cookie-trigger-button";
import { ScrollToTopButton } from "./scroll-to-top-button";

export async function PublicFooter() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";
  const isMapRoute = pathname.includes("/map");

  const siteT = await getTranslations("site");
  const t = await getTranslations("footer");

  const links = [
    { href: "/articles", label: t("articles") },
    { href: "/categories", label: t("categories") },
    { href: "/places", label: t("places") },
    { href: "/map", label: t("map") },
    { href: "/terms", label: t("terms") },
    { href: "/privacy", label: t("privacy") },
  ];

  // Small & simple footer ONLY on /map route
  if (isMapRoute) {
    return (
      <footer className="border-t border-white/20 dark:border-white/10 bg-background/70 backdrop-blur-xl text-foreground py-3 shadow-none">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground text-center sm:text-start">
          {/* Brand & Copyright */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-bold font-heading text-foreground hover:text-primary transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.svg"
                alt=""
                width={20}
                height={20}
                className="h-4 w-auto"
              />
              <span>{siteT("name")}</span>
            </Link>
            <span className="text-border">|</span>
            <span>
              © {new Date().getFullYear()} {siteT("name")}. {t("rights")}
            </span>
          </div>

          {/* Essential Navigation Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 font-medium">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-primary transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <span className="text-border">|</span>
            <CookieTriggerButton variant="link" label={t("cookieSettings")} />
            <ScrollToTopButton label={t("backToTop")} />
          </div>
        </div>
      </footer>
    );
  }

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
          <div className="md:col-span-8 flex flex-col gap-4">
            <Link href="/" className="inline-block w-fit group">
              <div className="flex items-center gap-3">
                <Image
                  src="/logo.svg"
                  alt={siteT("name")}
                  width={140}
                  height={50}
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

          {/* Explore Navigation */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <h3 className="text-sm font-bold font-heading text-foreground mb-1">
              {t("exploreTitle")}
            </h3>
            <ul className="flex flex-col gap-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5 group"
                  >
                    <span className="size-1 rounded-full bg-primary/40 group-hover:bg-primary transition-colors" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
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