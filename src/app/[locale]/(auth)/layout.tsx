"use client";

import React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { BrandLogo } from "@/components/shared/brand-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const siteT = useTranslations("site");
  const homeT = useTranslations("home");

  return (
    <main className="flex min-h-screen w-full bg-background text-foreground">
      {/* Visual Estuary Panel (Desktop Only) */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-e border-border/15 bg-linear-to-tr from-[#101420] via-[#1a233a] to-[#12141c] p-12 text-white lg:flex lg:w-1/2">
        {/* Nile & Sea flowing ambient background blobs */}
        <div className="absolute -start-20 top-1/4 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -end-20 bottom-1/4 h-80 w-80 rounded-full bg-secondary/15 blur-3xl" />

        {/* Brand Header with Logo */}
        <div className="relative z-10 text-start">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size="sm" alt="logo" className="h-8 w-auto" />
            <span className="text-white/95 font-heading text-2xl font-bold tracking-tight select-none">
              {siteT("name")}
            </span>
          </Link>
        </div>

        {/* Narrative Tagline & Description */}
        <div className="relative z-10 max-w-md space-y-6 text-start">
          <FadeInUp duration={0.8} z-index={10} y={30}>
            <span className="text-xs font-bold tracking-wider text-secondary uppercase">
              {locale === "ar"
                ? "منصة إعلامية مستقلة"
                : "Independent Media Platform"}
            </span>
            <h2 className="mt-2 text-4xl leading-tight font-extrabold tracking-tight md:text-5xl">
              {locale === "ar"
                ? "حكايات ممتدة من ملتقى النهر بالبحر"
                : "Stories extending from where the River meets the Sea"}
            </h2>
            <p className="pt-2 text-base leading-relaxed font-medium text-gray-300">
              {homeT("hero.subtitle")}
            </p>
          </FadeInUp>
        </div>

        {/* Coastal Estuary Footer Info */}
        <div className="relative z-10 text-start text-xs font-medium text-gray-400">
          <span>
            🌊 {locale === "ar" ? "ملتقى النهر والبحر" : "Where Nile meets Sea"}
          </span>
          <span className="mx-2">•</span>
          <span>{locale === "ar" ? "دمياط، مصر" : "Damietta, Egypt"}</span>
        </div>
      </div>

      {/* Auth Forms Panel (Desktop & Mobile) */}
      <div className="flex w-full items-center justify-center p-6 sm:p-12 md:p-16 lg:w-1/2">
        <div className="w-full max-w-md space-y-8 rounded-2xl p-6 text-start backdrop-blur-md sm:p-8 md:border md:border-border md:bg-card/40 md:shadow-2xs">
          <div className="mb-2 flex justify-center">
            <Link href="/" className="mb-2 flex items-center gap-2">
              <BrandLogo size="lg" alt="logo" />
              <span className="font-heading text-xl font-normal text-foreground/90 select-none">
                {siteT("name")}
              </span>
            </Link>
          </div>
          <div className="mb-6 h-px bg-linear-to-r from-transparent via-border to-transparent"></div>
          {children}
        </div>
      </div>
    </main>
  );
}
