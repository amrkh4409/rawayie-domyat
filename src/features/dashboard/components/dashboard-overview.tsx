"use client";

import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  FolderTree,
  MessagesSquare,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Tags,
  TrendingUp,
  Users,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";
import { useSession } from "@/providers/session-provider";
import type { DashboardOverview, TopArticleItem, UserStats } from "@/types/api/dashboard";
import { cn } from "@/lib/utils";

interface DashboardOverviewClientProps {
  overview: DashboardOverview | null;
  topArticles: TopArticleItem[];
  userStats: UserStats | null;
}

export function DashboardOverviewClient({
  overview,
  topArticles,
  userStats,
}: DashboardOverviewClientProps) {
  const { user } = useSession();

  // Aggregate counts safely
  const statusCounts = (overview?.articlesByStatus ?? []).reduce(
    (acc, curr) => {
      acc[curr.status] = curr._count;
      return acc;
    },
    {} as Record<string, number>,
  );

  const totalArticles = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
  const publishedArticles = statusCounts["PUBLISHED"] ?? 0;
  const pendingReviewArticles = statusCounts["PENDING_REVIEW"] ?? 0;
  const draftArticles = statusCounts["DRAFT"] ?? 0;
  const pendingComments = overview?.pendingComments ?? 0;
  const totalUsers = overview?.totalUsers ?? 0;
  const activeAuthors = userStats?.activeAuthors ?? 0;

  const statCards = [
    {
      title: "إجمالي المقالات",
      value: totalArticles,
      subtitle: `${publishedArticles} مقال منشور`,
      icon: Newspaper,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/20",
      href: "/admin/articles",
    },
    {
      title: "بانتظار المراجعة",
      value: pendingReviewArticles,
      subtitle: pendingReviewArticles > 0 ? "تتطلب اتخاذ إجراء" : "لا مقالات معلقة",
      icon: Clock,
      color: pendingReviewArticles > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400",
      bgColor: pendingReviewArticles > 0 ? "bg-amber-500/10" : "bg-emerald-500/10",
      borderColor: pendingReviewArticles > 0 ? "border-amber-500/30" : "border-emerald-500/20",
      href: "/admin/articles",
      highlight: pendingReviewArticles > 0,
    },
    {
      title: "تعليقات قيد المراجعة",
      value: pendingComments,
      subtitle: pendingComments > 0 ? "تتطلب الموافقة أو الرفض" : "القائمة مكتملة",
      icon: MessagesSquare,
      color: pendingComments > 0 ? "text-purple-600 dark:text-purple-400" : "text-emerald-600 dark:text-emerald-400",
      bgColor: pendingComments > 0 ? "bg-purple-500/10" : "bg-emerald-500/10",
      borderColor: pendingComments > 0 ? "border-purple-500/30" : "border-emerald-500/20",
      href: "/admin/comments",
      highlight: pendingComments > 0,
    },
    {
      title: "المستخدمون والكتّاب",
      value: totalUsers,
      subtitle: `${activeAuthors} كاتب نشط`,
      icon: Users,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/20",
      href: "/admin/dashboard",
    },
  ];

  const quickActions = [
    {
      title: "مراجعة المقالات",
      desc: "نشر وأرشفة ومراجعة محتوى الكتّاب",
      icon: Newspaper,
      href: "/admin/articles",
      count: pendingReviewArticles > 0 ? pendingReviewArticles : undefined,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      title: "مراجعة التعليقات",
      desc: "إدارة التعليقات ومكافحة السبام",
      icon: MessagesSquare,
      href: "/admin/comments",
      count: pendingComments > 0 ? pendingComments : undefined,
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
    {
      title: "هيكل الأقسام",
      desc: "إدارة التصنيفات والترتيب الهرمي",
      icon: FolderTree,
      href: "/admin/categories",
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      title: "إدارة الوسوم",
      desc: "إضافة وتعديل وحذف وسوم المقالات",
      icon: Tags,
      href: "/admin/tags",
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 end-0 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" />
                <span>مركز العمليات التحريرية</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
                مرحباً بك، {user?.name || "المحرر"}
              </h1>
              <p className="text-sm text-muted-foreground max-w-xl">
                لوحة تحكم منصة روائع دمياط — متابعة المقالات، مراجعة المشاركات وإدارة التصنيفات.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/studio/articles/new"
                className="inline-flex items-center gap-2 rounded-2xl border border-primary/50 bg-primary px-4 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <FileEdit className="size-4" />
                <span>كتابة مقال جديد</span>
              </Link>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* KPI Stats Grid */}
      <StaggerContainer delay={0.08} selector=".group" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className={cn(
                "group relative flex flex-col justify-between rounded-3xl border bg-card p-5 sm:p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5",
                card.borderColor,
                card.highlight && "ring-2 ring-primary/20",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={cn("flex size-11 items-center justify-center rounded-2xl border border-border/50", card.bgColor)}>
                  <Icon className={cn("size-5", card.color)} />
                </div>
                {card.highlight && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary animate-pulse">
                    إجراء مطلوب
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="text-3xl font-extrabold tracking-tight font-heading text-foreground">
                  {card.value}
                </div>
                <div className="mt-1 text-sm font-bold text-foreground/90">
                  {card.title}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground font-medium">
                  {card.subtitle}
                </div>
              </div>
            </Link>
          );
        })}
      </StaggerContainer>

      {/* Two-Column Grid: Pipeline & Top Articles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Article Status Pipeline */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-border/60 bg-card p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border/60">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <h2 className="font-heading text-base font-bold text-foreground">
                  توزيع حالات المحتوى
                </h2>
              </div>
              <Link
                href="/admin/articles"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="size-3 rtl:rotate-180" />
              </Link>
            </div>

            <div className="mt-5 space-y-3.5">
              {[
                { key: "PUBLISHED", label: "منشور ومتاح للقراء", count: publishedArticles, color: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
                { key: "PENDING_REVIEW", label: "قيد المراجعة والتدقيق", count: pendingReviewArticles, color: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
                { key: "DRAFT", label: "مسودات في الاستوديو", count: draftArticles, color: "bg-blue-500", text: "text-blue-600 dark:text-blue-400" },
                { key: "ARCHIVED", label: "مؤرشف", count: statusCounts["ARCHIVED"] ?? 0, color: "bg-muted-foreground", text: "text-muted-foreground" },
                { key: "REJECTED", label: "مرفوض للمراجعة", count: statusCounts["REJECTED"] ?? 0, color: "bg-destructive", text: "text-destructive" },
              ].map((st) => {
                const percent = totalArticles > 0 ? Math.round((st.count / totalArticles) * 100) : 0;
                return (
                  <div key={st.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground/90">{st.label}</span>
                      <span className={cn("font-bold", st.text)}>
                        {st.count} <span className="text-muted-foreground font-normal">({percent}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", st.color)}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-muted/40 p-3.5 border border-border/50 flex items-center gap-3 text-xs text-muted-foreground">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            <span>يتم تحديث الإحصائيات مباشرة مع كل تغيير في حالة المقالات.</span>
          </div>
        </div>

        {/* Right: Top Performing Articles */}
        <div className="lg:col-span-7 rounded-3xl border border-border/60 bg-card p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border/60">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                <h2 className="font-heading text-base font-bold text-foreground">
                  المقالات الأكثر تفاعلاً
                </h2>
              </div>
              <span className="text-xs text-muted-foreground font-medium">أعلى مشاهدات وحفظ</span>
            </div>

            <div className="mt-4 divide-y divide-border/50">
              {topArticles.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  لا توجد مقالات مسجلة بعد في قائمة التفاعل.
                </div>
              ) : (
                topArticles.slice(0, 5).map((article, idx) => (
                  <div
                    key={article.id}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-accent/40 rounded-xl px-2.5 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-6 flex items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/articles/${article.slug}`}
                          className="font-semibold text-sm text-foreground hover:text-primary transition-colors truncate block"
                        >
                          {article.title || "مقال غير معنون"}
                        </Link>
                        <span className="text-[11px] text-muted-foreground">
                          المعرف: {article.slug}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-xs font-bold text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md">
                        <Eye className="size-3" />
                        {article.viewCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md">
                        <Bookmark className="size-3" />
                        {article.bookmarkCount}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/50 flex justify-end">
            <Link
              href="/admin/articles"
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>إدارة كافة المقالات</span>
              <ArrowLeft className="size-3 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Action Center */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h2 className="font-heading text-lg font-bold text-foreground">
            الوصول السريع
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                href={action.href}
                className="group relative flex items-start gap-4 rounded-2xl border border-border/60 bg-card p-4 transition-all duration-200 hover:border-primary/40 hover:bg-accent/40 hover:shadow-md"
              >
                <div className={cn("flex size-10 items-center justify-center rounded-xl shrink-0 transition-transform group-hover:scale-105", action.color)}>
                  <Icon className="size-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                      {action.title}
                    </span>
                    {action.count !== undefined && (
                      <span className="size-5 flex items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                        {action.count}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug line-clamp-2">
                    {action.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
