"use client";

import { useTranslations } from "next-intl";
import {
  FileCheck2,
  MessageSquare,
  PenTool,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api/enums";

interface AdminDashboardHeroProps {
  userName: string;
  userRole: UserRole;
  pendingCommentsCount?: number;
}

export function AdminDashboardHero({
  userName,
  userRole,
  pendingCommentsCount = 0,
}: AdminDashboardHeroProps) {
  const t = useTranslations("admin.dashboard");

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return t("roleLabels.superAdmin");
      case "ADMIN":
        return t("roleLabels.admin");
      case "EDITOR":
        return t("roleLabels.editor");
      default:
        return role;
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.04] p-6 sm:p-8 lg:p-10 shadow-xs">
      {/* Coastal decorative glows */}
      <div
        className="pointer-events-none absolute -top-24 -end-24 size-80 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 start-1/3 size-64 rounded-full bg-sky-500/5 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left / Start: Greeting & Identity */}
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary border border-primary/20">
              <Sparkles className="size-3.5" />
              <span>{t("badge")}</span>
            </span>

            <Badge
              variant="outline"
              className="bg-background/80 font-medium text-xs px-2.5 py-0.5 border-border/70"
            >
              {userRole === "SUPER_ADMIN" ? (
                <ShieldAlert className="size-3 me-1 text-amber-500" />
              ) : (
                <ShieldCheck className="size-3 me-1 text-primary" />
              )}
              <span>{getRoleLabel(userRole)}</span>
            </Badge>

            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-background/60 px-2.5 py-0.5 rounded-full border border-border/40">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t("systemActive")}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight font-heading text-foreground">
            <span>{t("welcomePrefix")}</span>
            <span className="text-primary">{userName || t("defaultUserName")}</span>
          </h1>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {t("subtitle")}
          </p>
        </div>

        {/* Right / End: Quick action CTAs */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 pt-2 lg:pt-0">
          <Link
            href="/studio/articles/new"
            className={cn(
              buttonVariants({ size: "default" }),
              "gap-2 rounded-xl shadow-sm shadow-primary/20 font-bold text-xs sm:text-sm h-10 px-4",
            )}
          >
            <PenTool className="size-4" />
            <span>{t("actions.newArticle")}</span>
          </Link>

          <Link
            href="/admin/articles"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "gap-2 rounded-xl border-border/80 hover:bg-accent/60 font-semibold text-xs sm:text-sm h-10 px-4",
            )}
          >
            <FileCheck2 className="size-4 text-primary" />
            <span>{t("actions.reviewQueue")}</span>
          </Link>

          <Link
            href="/admin/comments"
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "relative gap-2 rounded-xl border-border/80 hover:bg-accent/60 font-semibold text-xs sm:text-sm h-10 px-4",
            )}
          >
            <MessageSquare className="size-4 text-sky-600 dark:text-sky-400" />
            <span>{t("actions.commentsQueue")}</span>
            {pendingCommentsCount > 0 && (
              <span className="inline-flex items-center justify-center size-5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold shadow-xs">
                {pendingCommentsCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
