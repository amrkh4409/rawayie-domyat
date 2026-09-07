import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";
import { HeroSection } from "@/components/core/home/hero-section";
import { FeaturesSection } from "@/components/core/home/features-section";
import { JoinBenefitsSection } from "@/components/core/home/join-benefits-section";
import { AboutSection } from "@/components/core/home/about-section";
import { StatsSection } from "@/components/core/home/stats-section";
import { ExploreCTASection } from "@/components/core/home/explore-cta-section";
import { LandingPageSkeleton } from "@/components/shared/skeletons";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <div className="w-full min-h-screen bg-background text-foreground selection:bg-primary/20">
      <Suspense fallback={<LandingPageSkeleton />}>
        <HeroSection />
        <FeaturesSection />
        <JoinBenefitsSection />
        <AboutSection />
        <StatsSection />
        <ExploreCTASection />
      </Suspense>
    </div>
  );
}