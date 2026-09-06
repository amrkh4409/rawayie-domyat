"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/shared/status-badge";
import { Pagination } from "@/components/shared/pagination";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleFlatView } from "@/types/api/article";
import { cn } from "@/lib/utils";

interface StudioArticlesManagerProps {
  articles: ArticleFlatView[];
  total: number;
  page: number;
  totalPages?: number;
}

type StatusFilter = "ALL" | "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "ARCHIVED";

export function StudioArticlesManager({
  articles,
  total,
  page,
  totalPages = 1,
}: StudioArticlesManagerProps) {
  const t = useTranslations("studio.myArticles");
  const ct = useTranslations("common.actions");
  const locale = useLocale();
  const isRtl = locale === "ar";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Status counts across current loaded articles
  const statusCounts = useMemo(() => {
    const counts = {
      ALL: articles.length,
      DRAFT: 0,
      PENDING_REVIEW: 0,
      PUBLISHED: 0,
      ARCHIVED: 0,
    };

    for (const a of articles) {
      if (a.status === "DRAFT") counts.DRAFT++;
      else if (a.status === "PENDING_REVIEW") counts.PENDING_REVIEW++;
      else if (a.status === "PUBLISHED") counts.PUBLISHED++;
      else if (a.status === "ARCHIVED") counts.ARCHIVED++;
    }

    return counts;
  }, [articles]);

  // Client-side search and status filter
  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      // Status filter
      if (selectedStatus !== "ALL" && article.status !== selectedStatus) {
        return false;
      }

      // Query search
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const title = article.title?.toLowerCase() || "";
      const excerpt = article.excerpt?.toLowerCase() || "";
      const id = article.id.toLowerCase();

      return title.includes(q) || excerpt.includes(q) || id.includes(q);
    });
  }, [articles, selectedStatus, searchQuery]);

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(t("copiedLink"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: "ALL", label: t("filterAll"), count: statusCounts.ALL },
    { id: "PUBLISHED", label: t("filterPublished"), count: statusCounts.PUBLISHED },
    { id: "DRAFT", label: t("filterDraft"), count: statusCounts.DRAFT },
    { id: "PENDING_REVIEW", label: t("filterPending"), count: statusCounts.PENDING_REVIEW },
    { id: "ARCHIVED", label: t("filterArchived"), count: statusCounts.ARCHIVED },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
      {/* ── 1. HEADER BANNER ────────────────────────────────────────── */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/60 bg-gradient-to-br from-primary/15 via-card to-accent/20 p-4 sm:p-6 md:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-80 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <FileText className="size-3.5" />
                <span>إدارة المحتوى والمقالات</span>
              </div>
              <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                {t("title")}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t("welcome")}
              </p>
            </div>

            <Link
              href="/studio/articles/new"
              className={buttonVariants({
                size: "sm",
                className:
                  "gap-1.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90 text-xs sm:self-start w-full sm:w-auto justify-center h-9 sm:h-8",
              })}
            >
              <Plus className="size-4" />
              <span>{t("newArticle")}</span>
            </Link>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. FILTER TABS & SEARCH CONTROLS ───────────────────────── */}
      <div className="space-y-3 sm:space-y-4">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStatus(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                selectedStatus === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border/60 bg-card/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
                  selectedStatus === tab.id
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar & View Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-9 sm:h-10 rounded-2xl border-border/60 bg-card/60 ps-9 pe-9 text-xs transition-all focus-visible:ring-primary/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-muted-foreground font-semibold">
              {filteredArticles.length} من {total} مقال
            </span>

            {/* View Mode Switcher */}
            <div className="flex items-center rounded-2xl border border-border/60 bg-card/60 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                  viewMode === "grid"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title={t("viewGrid")}
                aria-label={t("viewGrid")}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title={t("viewTable")}
                aria-label={t("viewTable")}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. ARTICLES LIST / GRID / EMPTY STATE ─────────────────── */}
      {filteredArticles.length === 0 ? (
        <FadeInUp>
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/70 bg-card/40 p-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText className="size-7" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h3 className="text-base font-bold text-foreground">
                {searchQuery || selectedStatus !== "ALL"
                  ? t("noFilterResults")
                  : t("empty.title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {searchQuery || selectedStatus !== "ALL"
                  ? "جرب إزالة كلمات البحث أو تغيير حالة التصفية للعثور على مقالاتك."
                  : t("emptyDescription")}
              </p>
            </div>

            {searchQuery || selectedStatus !== "ALL" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedStatus("ALL");
                }}
                className="mt-2 rounded-xl text-xs font-bold"
              >
                {t("clearFilters")}
              </Button>
            ) : (
              <Link
                href="/studio/articles/new"
                className={buttonVariants({
                  size: "sm",
                  className: "mt-2 rounded-xl text-xs font-bold",
                })}
              >
                <Plus className="size-3.5" />
                <span>{t("empty.action")}</span>
              </Link>
            )}
          </div>
        </FadeInUp>
      ) : viewMode === "grid" ? (
        /* ── GRID CARDS VIEW ── */
        <StaggerContainer
          selector=".studio-article-card"
          className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3"
          stagger={0.06}
        >
          {filteredArticles.map((article) => (
            <div
              key={article.id}
              className="studio-article-card opacity-0 group flex flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border border-border/60 bg-card/80 transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-xs text-start"
            >
              {/* Cover Image & Status Badge */}
              <div className="relative aspect-video w-full overflow-hidden bg-muted/30 border-b border-border/40">
                {article.cover?.url ? (
                  <Image
                    src={article.cover.url}
                    alt={article.title || ""}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground/40">
                    <ImageIcon className="size-10" />
                  </div>
                )}
                
                <div className="absolute start-3 top-3">
                  <StatusBadge status={article.status} domain="article" />
                </div>
              </div>

              {/* Content Body */}
              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 space-y-3 sm:space-y-4">
                <div className="space-y-1.5 sm:space-y-2">
                  <Link
                    href={`/studio/articles/${article.id}/edit`}
                    className="font-heading text-sm sm:text-base font-bold text-foreground hover:text-primary transition-colors line-clamp-2 block leading-snug"
                  >
                    {article.title || t("untitled")}
                  </Link>

                  {article.excerpt && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {article.excerpt}
                    </p>
                  )}
                </div>

                {/* Metadata & Actions */}
                <div className="space-y-3 pt-3 border-t border-border/40">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="size-3 text-muted-foreground" />
                      <span>
                        {formatDate(
                          article.publishedAt || article.scheduledAt || new Date().toISOString(),
                          locale as "ar" | "en",
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono">
                      <Eye className="size-3 text-muted-foreground" />
                      <span>{t("viewCount", { count: article.viewCount || 0 })}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1">
                      {article.status === "PUBLISHED" && article.slug && (
                        <>
                          <Link
                            href={`/articles/${article.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className={buttonVariants({
                              variant: "ghost",
                              size: "icon",
                              className: "size-8 rounded-xl text-muted-foreground hover:text-foreground",
                            })}
                            title={t("viewLive")}
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyLink(
                                `${window.location.origin}/articles/${article.slug}`,
                                article.id,
                              )
                            }
                            className={buttonVariants({
                              variant: "ghost",
                              size: "icon",
                              className: "size-8 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer",
                            })}
                            title={t("copyLink")}
                          >
                            {copiedId === article.id ? (
                              <Check className="size-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>

                    <Link
                      href={`/studio/articles/${article.id}/edit`}
                      className={buttonVariants({
                        size: "sm",
                        className:
                          "h-8 gap-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-2xs hover:bg-primary/90",
                      })}
                    >
                      <FileEdit className="size-3.5" />
                      <span>{t("editAction")}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </StaggerContainer>
      ) : (
        /* ── TABLE VIEW ── */
        <FadeInUp>
          <div className="overflow-hidden rounded-3xl border border-border/60 bg-card/80 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-border/50 bg-muted/30 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="p-4 text-start">{t("cover")}</th>
                    <th className="p-4 text-start">{t("title")}</th>
                    <th className="p-4 text-start">{t("status")}</th>
                    <th className="p-4 text-start">{t("date")}</th>
                    <th className="p-4 text-start">{t("views")}</th>
                    <th className="p-4 text-end">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredArticles.map((article) => (
                    <tr
                      key={article.id}
                      className="group transition-colors hover:bg-muted/20 text-start"
                    >
                      <td className="p-4 w-16">
                        <div className="relative size-12 overflow-hidden rounded-xl border border-border/50 bg-muted/20">
                          {article.cover?.url ? (
                            <Image
                              src={article.cover.url}
                              alt={article.title || ""}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-muted-foreground/50">
                              <ImageIcon className="size-5" />
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="p-4 max-w-xs sm:max-w-md">
                        <div className="space-y-1">
                          <Link
                            href={`/studio/articles/${article.id}/edit`}
                            className="font-heading font-bold text-foreground hover:text-primary transition-colors line-clamp-1 block text-sm"
                          >
                            {article.title || t("untitled")}
                          </Link>
                          {article.excerpt && (
                            <p className="text-muted-foreground line-clamp-1 text-[11px]">
                              {article.excerpt}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <StatusBadge status={article.status} domain="article" />
                      </td>

                      <td className="p-4 text-muted-foreground whitespace-nowrap">
                        {formatDate(
                          article.publishedAt || article.scheduledAt || new Date().toISOString(),
                          locale as "ar" | "en",
                        )}
                      </td>

                      <td className="p-4 font-mono font-semibold text-foreground whitespace-nowrap">
                        {article.viewCount || 0}
                      </td>

                      <td className="p-4 text-end whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {article.status === "PUBLISHED" && article.slug && (
                            <Link
                              href={`/articles/${article.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonVariants({
                                variant: "ghost",
                                size: "icon",
                                className: "size-8 rounded-xl text-muted-foreground hover:text-foreground",
                              })}
                              title={t("viewLive")}
                            >
                              <ExternalLink className="size-3.5" />
                            </Link>
                          )}

                          <Link
                            href={`/studio/articles/${article.id}/edit`}
                            className={buttonVariants({
                              size: "sm",
                              className:
                                "h-8 gap-1 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-2xs hover:bg-primary/90",
                            })}
                          >
                            <FileEdit className="size-3" />
                            <span>{t("editAction")}</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </FadeInUp>
      )}

      {/* ── 4. PAGINATION ─────────────────────────────────────────── */}
      {totalPages > 1 && (
        <FadeInUp className="pt-4 flex justify-center">
          <Pagination page={page} totalPages={totalPages} />
        </FadeInUp>
      )}
    </div>
  );
}
