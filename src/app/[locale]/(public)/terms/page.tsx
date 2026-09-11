import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  FileCheck,
  Landmark,
  Mail,
  MessageSquare,
  RefreshCw,
  Scale,
  Shield,
  Users,
} from "lucide-react";

import { routing } from "@/i18n/routing";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { LegalPageHeader } from "@/features/legal/components/legal-page-header";
import {
  LegalTableOfContents,
  type TocItem,
} from "@/features/legal/components/legal-table-of-contents";

interface TermsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: TermsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "terms" });

  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function TermsPage({ params }: TermsPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("terms");

  const tocItems: TocItem[] = [
    { id: "acceptance", title: t("sections.acceptance.title") },
    {
      id: "intellectual-property",
      title: t("sections.intellectualProperty.title"),
    },
    { id: "user-conduct", title: t("sections.userConduct.title") },
    { id: "user-accounts", title: t("sections.userAccounts.title") },
    { id: "disclaimer", title: t("sections.disclaimer.title") },
    { id: "modifications", title: t("sections.modifications.title") },
    { id: "governing-law", title: t("sections.governingLaw.title") },
    { id: "contact", title: t("sections.contact.title") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* 1. Header with GSAP Entrance & Tab Navigation */}
      <LegalPageHeader
        activePage="terms"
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
          {/* Section 1: Acceptance */}
          <FadeInUp delay={0.05}>
            <section
              id="acceptance"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FileCheck className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.acceptance.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.acceptance.p1")}
              </p>
              <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed border-s-4 border-s-primary">
                {t("sections.acceptance.p2")}
              </div>
            </section>
          </FadeInUp>

          {/* Section 2: Intellectual Property */}
          <FadeInUp delay={0.1}>
            <section
              id="intellectual-property"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Shield className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.intellectualProperty.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.intellectualProperty.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.intellectualProperty.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 3: User Conduct & Comments */}
          <FadeInUp delay={0.15}>
            <section
              id="user-conduct"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-secondary">
                <div className="size-9 rounded-xl bg-secondary/15 flex items-center justify-center text-secondary-foreground dark:text-secondary">
                  <MessageSquare className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.userConduct.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.userConduct.p1")}
              </p>
              <div className="rounded-xl border border-secondary/25 bg-secondary/[0.04] p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed border-s-4 border-s-secondary">
                {t("sections.userConduct.p2")}
              </div>
            </section>
          </FadeInUp>

          {/* Section 4: User Accounts */}
          <FadeInUp delay={0.2}>
            <section
              id="user-accounts"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Users className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.userAccounts.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.userAccounts.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.userAccounts.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 5: Disclaimers */}
          <FadeInUp delay={0.25}>
            <section
              id="disclaimer"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-amber-500 dark:text-amber-400">
                <div className="size-9 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <AlertCircle className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.disclaimer.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.disclaimer.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.disclaimer.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 6: Modifications */}
          <FadeInUp delay={0.3}>
            <section
              id="modifications"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <RefreshCw className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.modifications.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.modifications.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.modifications.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 7: Governing Law */}
          <FadeInUp delay={0.35}>
            <section
              id="governing-law"
              className="scroll-mt-28 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Landmark className="size-5" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  {t("sections.governingLaw.title")}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.governingLaw.p1")}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("sections.governingLaw.p2")}
              </p>
            </section>
          </FadeInUp>

          {/* Section 8: Legal Contact */}
          <FadeInUp delay={0.4}>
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
                  <Scale className="size-4" />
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
