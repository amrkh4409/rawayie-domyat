import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  Cookie,
  Database,
  Eye,
  HeartHandshake,
  Lock,
  Mail,
  Share2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

import { routing } from "@/i18n/routing";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { LegalPageHeader } from "@/features/legal/components/legal-page-header";
import {
  LegalTableOfContents,
  type TocItem,
} from "@/features/legal/components/legal-table-of-contents";
import { CookieTriggerButton } from "@/features/legal/components/cookie-trigger-button";

interface PrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "privacy" });

  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("privacy");

  const tocItems: TocItem[] = [
    { id: "overview", title: t("sections.overview.title") },
    { id: "data-collected", title: t("sections.dataCollected.title") },
    { id: "data-usage", title: t("sections.dataUsage.title") },
    { id: "cookies", title: t("sections.cookies.title") },
    { id: "data-sharing", title: t("sections.dataSharing.title") },
    { id: "data-security", title: t("sections.dataSecurity.title") },
    { id: "user-rights", title: t("sections.userRights.title") },
    { id: "minors", title: t("sections.minors.title") },
    { id: "contact", title: t("sections.contact.title") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* 1. Header with GSAP Entrance & Tab Navigation */}
      <LegalPageHeader
        activePage="privacy"
        badge={t("badge")}
        title={t("title")}
        subtitle={t("subtitle")}
        lastUpdated={t("lastUpdated")}
        readingTime={t("readingTime")}
        printLabel={t("print")}
        termsTabLabel={t("tabs.terms")}
        privacyTabLabel={t("tabs.privacy")}
      />

      {/* 2. Main Content & Sticky TOC Layout */}
      <div className="flex flex-col lg:flex-row gap-10 lg:gap-12 items-start">
        {/* Editorial Content Column */}
        <div className="w-full flex-1 space-y-8">
          {/* Section 1: Overview */}
          <FadeInUp delay={0.05}>
            <section
              id="overview"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <ShieldCheck className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.overview.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.overview.p1")}
              </p>
              <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed border-s-4 border-s-primary">
                {t("sections.overview.p2")}
              </div>
            </section>
          </FadeInUp>

          {/* Section 2: Data Collected */}
          <FadeInUp delay={0.1}>
            <section
              id="data-collected"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Database className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.dataCollected.title")}
                </h2>
              </div>
              <ul className="space-y-3 text-sm sm:text-base text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <span className="size-1.5 rounded-full bg-primary mt-2.5 shrink-0" />
                  <span>{t("sections.dataCollected.p1")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="size-1.5 rounded-full bg-secondary mt-2.5 shrink-0" />
                  <span>{t("sections.dataCollected.p2")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="size-1.5 rounded-full bg-primary/60 mt-2.5 shrink-0" />
                  <span>{t("sections.dataCollected.p3")}</span>
                </li>
              </ul>
            </section>
          </FadeInUp>

          {/* Section 3: Data Usage */}
          <FadeInUp delay={0.15}>
            <section
              id="data-usage"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-secondary">
                <div className="size-9 rounded-xl bg-secondary/15 flex items-center justify-center text-secondary-foreground dark:text-secondary">
                  <Eye className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.dataUsage.title")}
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-1">
                <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                    {t("sections.dataUsage.p1")}
                  </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                    {t("sections.dataUsage.p2")}
                  </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                    {t("sections.dataUsage.p3")}
                  </p>
                </div>
              </div>
            </section>
          </FadeInUp>

          {/* Section 4: Cookies & Interactive Trigger */}
          <FadeInUp delay={0.2}>
            <section
              id="cookies"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-5"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Cookie className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.cookies.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.cookies.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.cookies.p2")}
              </p>
              <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/[0.04] to-secondary/[0.04] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <span className="text-xs sm:text-sm text-foreground font-medium">
                  {t("sections.cookies.actionText")}
                </span>
                <CookieTriggerButton label={t("manageCookies")} />
              </div>
            </section>
          </FadeInUp>

          {/* Section 5: Data Sharing */}
          <FadeInUp delay={0.25}>
            <section
              id="data-sharing"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Share2 className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.dataSharing.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.dataSharing.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.dataSharing.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 6: Data Security */}
          <FadeInUp delay={0.3}>
            <section
              id="data-security"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Lock className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.dataSecurity.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.dataSecurity.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.dataSecurity.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 7: User Rights */}
          <FadeInUp delay={0.35}>
            <section
              id="user-rights"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-secondary">
                <div className="size-9 rounded-xl bg-secondary/15 flex items-center justify-center text-secondary-foreground dark:text-secondary">
                  <UserCheck className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.userRights.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.userRights.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.userRights.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 8: Minors */}
          <FadeInUp delay={0.4}>
            <section
              id="minors"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <HeartHandshake className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.minors.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.minors.p1")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 9: DPO Contact */}
          <FadeInUp delay={0.45}>
            <section
              id="contact"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Mail className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.contact.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.contact.p1")}
              </p>
              <div className="inline-block">
                <a
                  href={`mailto:${t("sections.contact.email")}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/15 transition-colors"
                >
                  <ShieldCheck className="size-4" />
                  <span>{t("sections.contact.email")}</span>
                </a>
              </div>
            </section>
          </FadeInUp>
        </div>

        {/* Sticky Table of Contents Sidebar */}
        <LegalTableOfContents
          title={t("tocTitle")}
          items={tocItems}
          contactCard={{
            title: t("contactCard.title"),
            description: t("contactCard.description"),
            cta: t("contactCard.cta"),
            email: t("sections.contact.email"),
          }}
        />
      </div>
    </div>
  );
}
