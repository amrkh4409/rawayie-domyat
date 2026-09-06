"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Lightbulb,
  PenTool,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { useSession } from "@/providers/session-provider";
import { formatDate } from "@/lib/utils/format-date";
import type { ArticleFlatView } from "@/types/api/article";
import type { MediaResponseDto } from "@/types/api/media";
import { cn } from "@/lib/utils";

interface StudioDashboardOverviewProps {
  articles: ArticleFlatView[];
  totalArticles: number;
  mediaItems: MediaResponseDto[];
  totalMedia: number;
}

export function StudioDashboardOverview({
  articles,
  totalArticles,
  mediaItems,
  totalMedia,
}: StudioDashboardOverviewProps) {
  const t = useTranslations("studio.dashboard");
  const ct = useTranslations("common.actions");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const { user } = useSession();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Compute status aggregates
  const counts = useMemo(() => {
    let drafts = 0;
    let pending = 0;
    let published = 0;
    let totalViews = 0;

    for (const a of articles) {
      if (a.status === "DRAFT") drafts++;
      else if (a.status === "PENDING_REVIEW") pending++;
      else if (a.status === "PUBLISHED") published++;
      totalViews += a.viewCount || 0;
    }

    return { drafts, pending, published, totalViews };
  }, [articles]);

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(t("copiedLink", { defaultValue: "تم نسخ الرابط بنجاح" }));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const statCards = [
    {
      title: t("totalArticles"),
      value: totalArticles,
      subtitle: `${counts.published} ${t("published")}`,
      icon: FileText,
      gradient: "from-blue-500/10 via-card to-blue-500/5",
      border: "hover:border-blue-500/30",
      iconBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
      href: "/studio/articles",
    },
    {
      title: t("drafts"),
      value: counts.drafts,
      subtitle: "قيد العمل والتعديل",
      icon: FileEdit,
      gradient: "from-amber-500/10 via-card to-amber-500/5",
      border: "hover:border-amber-500/30",
      iconBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      href: "/studio/articles",
    },
    {
      title: t("pendingReview"),
      value: counts.pending,
      subtitle: "بانتظار موافقة التحرير",
      icon: Clock,
      gradient: "from-purple-500/10 via-card to-purple-500/5",
      border: "hover:border-purple-500/30",
      iconBg: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
      href: "/studio/articles",
    },
    {
      title: t("published"),
      value: counts.published,
      subtitle: "متاح للقراء على الموقع",
      icon: CheckCircle2,
      gradient: "from-emerald-500/10 via-card to-emerald-500/5",
      border: "hover:border-emerald-500/30",
      iconBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      href: "/studio/articles",
    },
    {
      title: t("totalViews"),
      value: counts.totalViews.toLocaleString(),
      subtitle: "تفاعل القرّاء مع مقالاتك",
      icon: Eye,
      gradient: "from-cyan-500/10 via-card to-cyan-500/5",
      border: "hover:border-cyan-500/30",
      iconBg: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
      href: "/studio/articles",
    },
    {
      title: t("mediaCount"),
      value: totalMedia,
      subtitle: "صور وملفات مرفوعة",
      icon: Images,
      gradient: "from-rose-500/10 via-card to-rose-500/5",
      border: "hover:border-rose-500/30",
      iconBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
      href: "/studio/media",
    },
  ];

  // Recent 5 articles
  const recentArticles = articles.slice(0, 5);
  // Recent 6 media items
  const recentMedia = mediaItems.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
      {/* ── 1. AUTHOR HERO CONTROL BANNER ──────────────────────────── */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/60 bg-gradient-to-br from-primary/15 via-card to-accent/20 p-4 sm:p-6 md:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-80 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Sparkles className="size-3.5" />
                <span>{t("authorBadge")}</span>
              </div>
              <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                {t("greeting", { name: user?.name || "الكاتب" })}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t("subtitle")}
              </p>
            </div>

            {/* Quick Actions in Hero */}
            <div className="flex flex-row items-center gap-2 sm:gap-2.5 sm:self-start w-full sm:w-auto">
              <Link
                href="/studio/articles/new"
                className={buttonVariants({
                  size: "sm",
                  className:
                    "flex-1 sm:flex-initial justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90 text-xs h-9 sm:h-8",
                })}
              >
                <Plus className="size-3.5 sm:size-4" />
                <span>{t("writeNew")}</span>
              </Link>
              <Link
                href="/studio/media"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                    "flex-1 sm:flex-initial justify-center gap-1.5 rounded-xl border-border/60 bg-card/60 backdrop-blur-xs hover:bg-accent text-xs h-9 sm:h-8",
                })}
              >
                <Images className="size-3.5 sm:size-4 text-primary" />
                <span>{t("quickUpload")}</span>
              </Link>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. KPI METRICS RIBBON (6 STAT CARDS) ───────────────────── */}
      <StaggerContainer
        selector=".studio-stat-card"
        className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-3 lg:grid-cols-6"
        stagger={0.06}
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className={cn(
                "studio-stat-card opacity-0 group flex flex-col justify-between rounded-xl sm:rounded-2xl border border-border/60 bg-gradient-to-br p-3 sm:p-4 transition-all duration-200 hover:shadow-xs",
                card.gradient,
                card.border,
              )}
            >
              <div className="flex items-center justify-between">
                <div
                  className={cn(
                    "flex size-7 sm:size-8 items-center justify-center rounded-lg sm:rounded-xl",
                    card.iconBg,
                  )}
                >
                  <Icon className="size-3.5 sm:size-4" />
                </div>
                <ArrowUpLeft className="size-3 text-muted-foreground transition-transform group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:rotate-0 ltr:rotate-90" />
              </div>

              <div className="mt-2.5 sm:mt-3 space-y-0.5 text-start">
                <p className="text-lg sm:text-2xl font-black tracking-tight text-foreground font-heading">
                  {card.value}
                </p>
                <p className="text-[11px] sm:text-xs font-bold text-foreground/90 line-clamp-1">
                  {card.title}
                </p>
                <p className="text-[9px] sm:text-[10px] text-muted-foreground line-clamp-1">
                  {card.subtitle}
                </p>
              </div>
            </Link>
          );
        })}
      </StaggerContainer>

      {/* ── 3. TWO-COLUMN WORKSTATION GRID ────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left / Main Column (8 cols): Recent Articles */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div className="text-start">
              <h2 className="font-heading text-lg font-bold text-foreground">
                {t("recentArticlesTitle")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("recentArticlesSubtitle")}
              </p>
            </div>
            <Link
              href="/studio/articles"
              className="group inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <span>{t("viewAllArticles")}</span>
              <span className="text-[11px] font-mono font-normal">({totalArticles})</span>
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5 rtl:rotate-0 ltr:rotate-180" />
            </Link>
          </div>

          {recentArticles.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/40 p-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FileText className="size-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">
                  {t("noRecentArticles")}
                </p>
              </div>
              <Link
                href="/studio/articles/new"
                className={buttonVariants({
                  size: "sm",
                  className: "rounded-xl font-bold text-xs mt-1",
                })}
              >
                <Plus className="size-3.5" />
                <span>{t("writeNew")}</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentArticles.map((article) => (
                <div
                  key={article.id}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/80 p-4 transition-all hover:border-primary/30 hover:bg-card hover:shadow-xs text-start"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Optional Thumbnail or Icon */}
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border/50 bg-muted/30">
                      {article.cover?.url ? (
                        <Image
                          src={article.cover.url}
                          alt={article.title || ""}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground/60">
                          <ImageIcon className="size-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        href={`/studio/articles/${article.id}/edit`}
                        className="font-heading text-sm font-bold text-foreground hover:text-primary transition-colors line-clamp-1 block"
                      >
                        {article.title || "مقال بدون عنوان"}
                      </Link>
                      
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <StatusBadge status={article.status} domain="article" />
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3 text-muted-foreground" />
                          <span>
                            {formatDate(
                              article.publishedAt || article.scheduledAt || new Date().toISOString(),
                              locale as "ar" | "en",
                            )}
                          </span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="size-3 text-muted-foreground" />
                          <span>{article.viewCount || 0}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40 w-full sm:w-auto shrink-0">
                    <div className="flex items-center gap-1 sm:hidden text-[10px] text-muted-foreground">
                      <span>إجراءات سريعة</span>
                    </div>

                    <div className="flex items-center gap-1.5">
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
                          title="معاينة بالموقع"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      )}

                      <Link
                        href={`/studio/articles/${article.id}/edit`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className:
                            "h-8 px-3 gap-1 rounded-xl text-xs border-border/60 hover:bg-primary hover:text-primary-foreground font-semibold",
                        })}
                      >
                        <FileEdit className="size-3" />
                        <span>تعديل</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right / Side Column (4 cols): Quick Media & Creator Tips */}
        <div className="space-y-6 lg:col-span-4">
          {/* Quick Media Gallery Strip */}
          <div className="rounded-3xl border border-border/60 bg-card/70 p-5 shadow-xs text-start space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h3 className="font-heading text-sm font-bold text-foreground">
                  {t("recentMediaTitle")}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {totalMedia} ملف في مكتبتك
                </p>
              </div>
              <Link
                href="/studio/media"
                className="text-xs font-bold text-primary hover:underline"
              >
                {t("viewAllMedia")}
              </Link>
            </div>

            {recentMedia.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                <Images className="mx-auto size-6 text-muted-foreground/60 mb-2" />
                <p>{t("noRecentMedia")}</p>
                <Link
                  href="/studio/media"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "rounded-xl text-xs mt-3",
                  })}
                >
                  <Plus className="size-3.5" />
                  <span>{t("quickUpload")}</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {recentMedia.map((item) => (
                  <div
                    key={item.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-border/50 bg-muted/20"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.alt || ""}
                      className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(item.url, item.id)}
                      className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
                      title="نسخ الرابط"
                    >
                      {copiedId === item.id ? (
                        <Check className="size-4 text-emerald-400" />
                      ) : (
                        <Copy className="size-4 text-white" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Creator Tips & Guidelines */}
          <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-accent/10 p-5 shadow-xs text-start space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Lightbulb className="size-4" />
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider">
                {t("creatorTipsTitle")}
              </h3>
            </div>
            <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                <span>{t("creatorTip1")}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                <span>{t("creatorTip2")}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                <span>{t("creatorTip3")}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
