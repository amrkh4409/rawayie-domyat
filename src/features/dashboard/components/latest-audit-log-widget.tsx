"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Clock, ShieldCheck, User } from "lucide-react";

import { getAuditLog } from "@/lib/api/dashboard";
import { formatDate } from "@/lib/utils/format-date";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { AuditLogEntry } from "@/types/api/dashboard";

export function LatestAuditLogWidget() {
  const locale = useLocale() as "ar" | "en";
  const t = useTranslations("admin.dashboard");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "audit-log", "latest-8"],
    queryFn: () => getAuditLog({ page: 1, limit: 8 }),
  });

  const entries = data?.items ?? [];

  const getActionBadge = (action: string) => {
    if (action.includes("DELETE") || action.includes("BAN")) {
      return {
        className: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
      };
    }
    if (action.includes("ROLE") || action.includes("UPDATE")) {
      return {
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
    }
    return {
      className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    };
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0">
            <ShieldCheck className="size-4.5" />
          </span>
          <div>
            <h3 className="text-base font-bold font-heading text-foreground">
              {t("latestAuditTitle")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("latestAuditSubtitle")}
            </p>
          </div>
        </div>

        <Link
          href="/admin/audit-log"
          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline shrink-0"
        >
          <span>{t("viewFullLog")}</span>
          <ArrowUpRight className="size-3.5 rtl:rotate-0 ltr:rotate-90" />
        </Link>
      </div>

      {/* Transactions List */}
      <div className="divide-y divide-border/40">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-7 rounded-lg" />
                <div className="space-y-1">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-2.5 w-44" />
                </div>
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {t("latestAuditEmpty")}
          </p>
        ) : (
          entries.map((entry) => {
            const badge = getActionBadge(entry.action);
            return (
              <div
                key={entry.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 group hover:bg-accent/30 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Badge
                    variant="outline"
                    className={cn(
                      "font-mono text-[10px] px-2 py-0.5 shrink-0 uppercase tracking-tight",
                      badge.className,
                    )}
                  >
                    {entry.action.replace(/_/g, " ")}
                  </Badge>

                  <span className="text-xs text-muted-foreground truncate">
                    {t("entityLabel")}{" "}
                    <span className="font-semibold text-foreground">{entry.entityType}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-muted-foreground shrink-0">
                  <span className="flex items-center gap-1 text-[11px]">
                    <User className="size-3 text-primary" />
                    <span>{entry.actor?.name || t("systemActor")}</span>
                  </span>

                  <span className="flex items-center gap-1 text-[10px]">
                    <Clock className="size-3" />
                    <span>{formatDate(entry.createdAt, locale)}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer link */}
      <div className="pt-3 border-t border-border/40 flex items-center justify-between text-xs">
        <span className="text-[11px] text-muted-foreground">
          {t("immutableFooter")}
        </span>
        <Link
          href="/admin/audit-log"
          className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
        >
          {t("fullAuditLink")}
        </Link>
      </div>
    </div>
  );
}
