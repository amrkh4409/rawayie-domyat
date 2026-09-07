"use client";

import { useTranslations } from "next-intl";
import {
  FolderTree,
  Image as ImageIcon,
  MessageSquare,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { ROLE_RANK } from "@/lib/auth/role-permissions";
import type { UserRole } from "@/types/api/enums";
import { cn } from "@/lib/utils";

interface AdminQuickActionsProps {
  userRole: UserRole;
  className?: string;
}

export function AdminQuickActions({
  userRole,
  className,
}: AdminQuickActionsProps) {
  const t = useTranslations("admin.dashboard");

  const rank = ROLE_RANK[userRole] ?? 0;
  const isSuperAdmin = rank >= ROLE_RANK.SUPER_ADMIN;

  const actions = [
    {
      href: "/admin/comments",
      title: t("actions.commentsQueue"),
      description: t("quickActionDescriptions.commentsQueue"),
      icon: MessageSquare,
      iconColor: "text-sky-600 dark:text-sky-400",
      iconBg: "bg-sky-500/10 dark:bg-sky-500/20 border-sky-500/20",
      accentBorder: "group-hover:border-sky-500/50",
      category: t("quickActionCategories.commentsQueue"),
    },
    {
      href: "/admin/media",
      title: t("actions.mediaLibrary"),
      description: t("quickActionDescriptions.mediaLibrary"),
      icon: ImageIcon,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20",
      accentBorder: "group-hover:border-amber-500/50",
      category: t("quickActionCategories.mediaLibrary"),
    },
    {
      href: "/admin/categories",
      title: t("actions.categories"),
      description: t("quickActionDescriptions.categories"),
      icon: FolderTree,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/20",
      accentBorder: "group-hover:border-emerald-500/50",
      category: t("quickActionCategories.categories"),
    },
    ...(isSuperAdmin
      ? [
          {
            href: "/admin/audit-log",
            title: t("actions.auditLog"),
            description: t("quickActionDescriptions.auditLog"),
            icon: ShieldAlert,
            iconColor: "text-rose-600 dark:text-rose-400",
            iconBg: "bg-rose-500/10 dark:bg-rose-500/20 border-rose-500/20",
            accentBorder: "group-hover:border-rose-500/50",
            category: t("quickActionCategories.auditLog"),
          },
        ]
      : []),
  ];

  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <span>{t("quickActions")}</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t("quickActionsSubtitle")}
          </p>
        </div>
        <span className="text-xs font-semibold text-muted-foreground bg-muted/60 px-3 py-1 rounded-full border border-border/40 self-start sm:self-auto">
          {t("managementAreasCount", { count: actions.length })}
        </span>
      </div>

      <div
        className={cn(
          "grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5",
          isSuperAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3",
        )}
      >
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className={cn(
                "group relative flex flex-col justify-between p-5 rounded-2xl border border-border/70 bg-card/70 hover:bg-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200",
                action.accentBorder,
              )}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-xl border transition-transform group-hover:scale-105",
                      action.iconBg,
                      action.iconColor,
                    )}
                  >
                    <Icon className="size-5" />
                  </span>

                  <span className="flex size-8 items-center justify-center rounded-full bg-muted/60 text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-110 transition-all duration-200">
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:rotate-45 rtl:group-hover:-rotate-45" />
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold text-muted-foreground/80 uppercase tracking-wider bg-background/80 px-2 py-0.5 rounded-md border border-border/40">
                      {action.category}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-foreground group-hover:text-primary transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-1 line-clamp-2">
                    {action.description}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
