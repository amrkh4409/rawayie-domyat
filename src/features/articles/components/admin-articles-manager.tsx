"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  Globe,
  Languages,
  Newspaper,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import type { ArticleAdminView } from "@/types/api/article";
import type { ArticleStatus } from "@/types/api/enums";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

const STATUS_FILTERS: { key: "ALL" | ArticleStatus; labelKey: string }[] = [
  { key: "ALL", labelKey: "filterAll" },
  { key: "PENDING_REVIEW", labelKey: "statusPendingReview" },
  { key: "DRAFT", labelKey: "statusDraft" },
  { key: "PUBLISHED", labelKey: "statusPublished" },
  { key: "REJECTED", labelKey: "statusRejected" },
  { key: "ARCHIVED", labelKey: "statusArchived" },
];

const LANG_FILTERS: { key: "ALL" | "AR" | "EN" | "BOTH"; labelKey: string }[] = [
  { key: "ALL", labelKey: "langAll" },
  { key: "AR", labelKey: "langAr" },
  { key: "EN", labelKey: "langEn" },
  { key: "BOTH", labelKey: "langBoth" },
];

interface AdminArticlesManagerProps {
  articles: ArticleAdminView[];
}

export function AdminArticlesManager({ articles }: AdminArticlesManagerProps) {
  const t = useTranslations("admin.articles");

  const [selectedStatus, setSelectedStatus] = useState<"ALL" | ArticleStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLang, setSelectedLang] = useState<"ALL" | "AR" | "EN" | "BOTH">("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: articles.length };
    articles.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return counts;
  }, [articles]);

  // Filtered list
  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      // 1. Status Filter
      if (selectedStatus !== "ALL" && article.status !== selectedStatus) {
        return false;
      }

      // 2. Language Filter
      const hasAR = article.translations.some((tr) => tr.locale === "AR" && tr.title?.trim());
      const hasEN = article.translations.some((tr) => tr.locale === "EN" && tr.title?.trim());

      if (selectedLang === "AR" && !hasAR) return false;
      if (selectedLang === "EN" && !hasEN) return false;
      if (selectedLang === "BOTH" && (!hasAR || !hasEN)) return false;

      // 3. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesTitle = article.translations.some((tr) =>
          tr.title?.toLowerCase().includes(q),
        );
        const matchesSlug = article.slug?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesSlug) return false;
      }

      return true;
    });
  }, [articles, selectedStatus, selectedLang, searchQuery]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const validPage = Math.min(currentPage, totalPages);
  const paginatedArticles = useMemo(() => {
    const start = (validPage - 1) * PAGE_SIZE;
    return filteredArticles.slice(start, start + PAGE_SIZE);
  }, [filteredArticles, validPage]);

  const hasActiveFilters = selectedStatus !== "ALL" || selectedLang !== "ALL" || searchQuery.trim() !== "";

  function handleStatusChange(status: "ALL" | ArticleStatus) {
    setSelectedStatus(status);
    setCurrentPage(1);
  }

  function handleLangChange(lang: "ALL" | "AR" | "EN" | "BOTH") {
    setSelectedLang(lang);
    setCurrentPage(1);
  }

  function handleResetFilters() {
    setSelectedStatus("ALL");
    setSelectedLang("ALL");
    setSearchQuery("");
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 end-0 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" />
                <span>{t("managerBadge")}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
                {t("title")}
              </h1>
              <p className="text-sm text-muted-foreground max-w-xl">
                {t("managerDescription")}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/studio/articles/new"
                className="inline-flex items-center gap-2 rounded-2xl border border-primary/50 bg-primary px-4 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <FileEdit className="size-4" />
                <span>{t("newArticle")}</span>
              </Link>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* Clear and Simple Filter Section */}
      <FadeInUp delay={0.05}>
        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-5 space-y-4">
          {/* Status Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {STATUS_FILTERS.map((filter) => {
              const count = statusCounts[filter.key] ?? 0;
              const isActive = selectedStatus === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => handleStatusChange(filter.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors border",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary font-bold"
                      : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span>{t(filter.labelKey)}</span>
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.2 text-[11px] font-mono",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground font-bold"
                        : "bg-background text-muted-foreground border border-border/50",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="ms-auto h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5 rounded-xl border border-dashed border-border/70"
              >
                <RotateCcw className="size-3" />
                <span>{t("resetFilters")}</span>
              </Button>
            )}
          </div>

          {/* Secondary Controls: Search & Language Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border/50">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={t("searchPlaceholder")}
                className="ps-9 pe-9 rounded-xl bg-background text-xs sm:text-sm h-9 border-border/70 focus-visible:ring-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Language Segmented Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1">
                <Languages className="size-3.5 text-primary" />
                <span>{t("language")}</span>
              </span>
              <div className="inline-flex rounded-xl border border-border/70 bg-muted/20 p-0.5">
                {LANG_FILTERS.map((lang) => (
                  <button
                    key={lang.key}
                    type="button"
                    onClick={() => handleLangChange(lang.key)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                      selectedLang === lang.key
                        ? "bg-background text-foreground border border-border/60 shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(lang.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* Articles Cards List */}
      {paginatedArticles.length === 0 ? (
        <FadeInUp delay={0.1}>
          <EmptyState
            icon={Newspaper}
            title={t("title")}
            description={
              hasActiveFilters
                ? t("emptyFiltered")
                : t("emptyManager")
            }
          />
        </FadeInUp>
      ) : (
        <StaggerContainer delay={0.1} selector=".admin-article-card" className="space-y-3">
          {paginatedArticles.map((article) => {
            const arTranslation = article.translations.find((tr) => tr.locale === "AR");
            const enTranslation = article.translations.find((tr) => tr.locale === "EN");
            const hasAR = Boolean(arTranslation?.title?.trim());
            const hasEN = Boolean(enTranslation?.title?.trim());
            const primaryTitle = arTranslation?.title || enTranslation?.title || t("untitled");

            return (
              <div
                key={article.id}
                className="admin-article-card group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border/60 bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent/30"
              >
                {/* Right: Article Details & Language Tags */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="size-11 flex items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0 border border-primary/20">
                    <Newspaper className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    {/* Title */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="font-bold text-base text-foreground hover:text-primary transition-colors line-clamp-1 font-heading"
                      >
                        {primaryTitle}
                      </Link>
                    </div>

                    {/* Meta Row: Slug & Language Tags */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {article.slug && (
                        <span className="font-mono text-[11px] text-muted-foreground/80 bg-muted/60 px-2 py-0.5 rounded-lg border border-border/40">
                          {article.slug}
                        </span>
                      )}

                      {/* Language Support Tags */}
                      <div className="flex items-center gap-1.5">
                        {hasAR && (
                          <span
                            title={arTranslation?.title}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/90"
                          >
                            <span className="size-1.5 rounded-full bg-primary shrink-0" />
                            <span>{t("langLabelAr")}</span>
                          </span>
                        )}

                        {hasEN && (
                          <span
                            title={enTranslation?.title}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/90"
                          >
                            <span className="size-1.5 rounded-full bg-blue-500 shrink-0" />
                            <span>{t("langLabelEn")}</span>
                          </span>
                        )}

                        {article.isComplete ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">
                            <Globe className="size-3 text-primary shrink-0" />
                            <span>{t("langBoth")}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-amber-500/80 shrink-0" />
                            <span>{t("langSingle")}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Left: Status & Action Button */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/40">
                  <StatusBadge status={article.status} domain="article" />

                  <Link
                    href={`/admin/articles/${article.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    <span>{t("review")}</span>
                    <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            );
          })}
        </StaggerContainer>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <FadeInUp delay={0.15}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/50">
            <div className="text-xs text-muted-foreground font-medium">
              {t("paginationRange", {
                from: (validPage - 1) * PAGE_SIZE + 1,
                to: Math.min(validPage * PAGE_SIZE, filteredArticles.length),
                total: filteredArticles.length,
              })}
            </div>

            <nav className="flex items-center gap-2" aria-label={t("paginationNavAria")}>
              <Button
                variant="outline"
                size="sm"
                disabled={validPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-xl gap-1 text-xs font-bold border-border/80"
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
                <span>{t("previous")}</span>
              </Button>

              <div className="flex items-center gap-1 px-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      "size-8 rounded-lg text-xs font-bold transition-colors border",
                      pageNum === validPage
                        ? "bg-primary text-primary-foreground border-primary font-extrabold"
                        : "border-transparent hover:bg-accent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={validPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl gap-1 text-xs font-bold border-border/80"
              >
                <span>{t("next")}</span>
                <ChevronLeft className="size-4 rtl:rotate-180" />
              </Button>
            </nav>
          </div>
        </FadeInUp>
      )}
    </div>
  );
}
