import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArrowRight, FolderTree } from "lucide-react";

import { getCategories } from "@/lib/api/categories";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/api/enums";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";

interface CategoriesPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CategoriesPage({ params }: CategoriesPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const apiLocale = locale.toUpperCase() as Locale;
  const t = await getTranslations();

  const categories = await getCategories({ locale: apiLocale, limit: 100 });

  if (categories.items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <EmptyState title={t("categories.empty.title")} />
      </div>
    );
  }

  const exploreText = t("categories.explore");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* 1. Simple, Clean Editorial Hero Header */}
      <FadeInUp>
        <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
          {/* Categories Count Pill */}
          {categories.total !== undefined && (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-0.5 text-xs font-semibold text-muted-foreground">
              <FolderTree className="size-3 text-primary/70" />
              <span>
                {t("categories.listing.totalCount", { count: categories.total })}
              </span>
            </div>
          )}

          {/* High-Contrast Crisp Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight">
            {t("categories.title")}
          </h1>

          {/* Description */}
          <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
            {t("categories.listing.subtitle")}
          </p>
        </div>
      </FadeInUp>

      <StaggerContainer delay={0.15} selector=".group" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {categories.items.map((c, idx) => (
          <Link
            key={c.id}
            href={`/categories/${c.slug}`}
            className="group relative flex flex-col justify-between h-full bg-card hover:bg-accent/40 border border-border/50 rounded-3xl p-6 sm:p-8 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 overflow-hidden"
          >
            <div className="relative z-10 flex flex-col h-full grow">
              <div className="mb-6 flex items-center justify-between">
                <span className="size-12 flex items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-lg group-hover:scale-110 transition-transform border border-primary/20">
                  {idx + 1}
                </span>
                <ArrowRight 
                  className="size-5 text-primary opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-3 group-hover:translate-x-0 rtl:rotate-180"
                />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold mb-2.5 group-hover:text-primary transition-colors font-heading text-foreground">
                {c.name}
              </h2>

              <p className="text-muted-foreground text-sm leading-relaxed grow line-clamp-3">
                {c.description || t("categories.descriptionFallback")}
              </p>

              <div className="mt-6 pt-5 border-t border-border/50">
                <span className="text-xs font-bold tracking-wider uppercase text-primary/80 group-hover:text-primary transition-colors">
                  {exploreText}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </StaggerContainer>
    </div>
  );
}
