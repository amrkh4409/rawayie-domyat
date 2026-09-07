"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Shield, User, Users } from "lucide-react";

import { getUsers } from "@/lib/api/users";
import { formatDate } from "@/lib/utils/format-date";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api/enums";

export function LatestUsersWidget() {
  const locale = useLocale() as "ar" | "en";
  const t = useTranslations("admin.dashboard");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", "latest"],
    queryFn: () => getUsers({ page: 1, limit: 5 }),
  });

  const users = data?.items ?? [];

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return {
          label: t("roleShortLabels.superAdmin"),
          className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        };
      case "ADMIN":
        return {
          label: t("roleShortLabels.admin"),
          className: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
        };
      case "EDITOR":
        return {
          label: t("roleShortLabels.editor"),
          className: "bg-primary/15 text-primary border-primary/30",
        };
      case "AUTHOR":
        return {
          label: t("roleShortLabels.author"),
          className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
        };
      default:
        return {
          label: t("roleShortLabels.user"),
          className: "bg-muted text-muted-foreground border-border/60",
        };
    }
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
            <Users className="size-4.5" />
          </span>
          <div>
            <h3 className="text-base font-bold font-heading text-foreground">
              {t("latestUsersTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("latestUsersSubtitle")}
            </p>
          </div>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline shrink-0"
        >
          <span>{t("viewAll")}</span>
          <ArrowUpRight className="size-3.5 rtl:rotate-0 ltr:rotate-90" />
        </Link>
      </div>

      {/* User Rows */}
      <div className="divide-y divide-border/40">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-8 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-36" />
                </div>
              </div>
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
          ))
        ) : users.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {t("latestUsersEmpty")}
          </p>
        ) : (
          users.map((u) => {
            const roleBadge = getRoleBadge(u.role);
            return (
              <div
                key={u.id}
                className="py-2.5 flex items-center justify-between gap-3 group hover:bg-accent/30 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                    {u.avatarUrl ? (
                      <img
                        src={u.avatarUrl}
                        alt={u.name}
                        className="size-full rounded-full object-cover"
                      />
                    ) : (
                      <span>{u.name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                      {u.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {u.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-block text-[10px] text-muted-foreground">
                    {formatDate(u.createdAt, locale)}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn("text-[10px] px-2 py-0 font-semibold", roleBadge.className)}
                  >
                    {roleBadge.label}
                  </Badge>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer link */}
      <div className="pt-3 border-t border-border/40 flex items-center justify-between text-xs">
        <span className="text-[11px] text-muted-foreground">
          {t("rolesCeilingHint")}
        </span>
        <Link
          href="/admin/users"
          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {t("usersDashboardLink")}
        </Link>
      </div>
    </div>
  );
}
