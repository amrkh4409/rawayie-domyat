import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Activity, Database, Fingerprint, ShieldCheck } from "lucide-react";

import { AuditLogTable } from "@/features/dashboard/components/audit-log-table";
import { Badge } from "@/components/ui/badge";
import { requireMinRole } from "@/lib/auth/require-role";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("auditLog") };
}

export default async function AdminAuditLogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // SUPER_ADMIN only — §39.13; an ADMIN gets the /403 redirect from
  // requireMinRole (ROLE_RANK[ADMIN] < ROLE_RANK[SUPER_ADMIN]).
  await requireMinRole(
    "SUPER_ADMIN",
    locale === "en" ? "/en/admin/audit-log" : "/admin/audit-log",
    locale,
  );
  const t = await getTranslations("admin.auditLog");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6 sm:space-y-8">
      {/* Hero Header Card */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-rose-500/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
        <div className="absolute top-0 end-0 size-72 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variant="outline"
                className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 text-xs px-2.5 py-0.5 font-bold gap-1"
              >
                <ShieldCheck className="size-3.5" />
                <span>{t("badge")}</span>
              </Badge>
              <Badge
                variant="outline"
                className="bg-muted/80 text-muted-foreground border-border/60 text-xs px-2.5 py-0.5 font-semibold gap-1"
              >
                <Database className="size-3 text-primary" />
                <span>{t("immutableBadge")}</span>
              </Badge>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground">
              {t("title")}
            </h1>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t("description")}
            </p>
          </div>

          {/* Quick Security Pillars */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl border border-border/60 bg-background/60 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Fingerprint className="size-4 text-rose-600 dark:text-rose-400" />
                <span>{t("pillarIpTitle")}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t("pillarIpDescription")}
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-background/60 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Activity className="size-4 text-primary" />
                <span>{t("pillarAppendTitle")}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t("pillarAppendDescription")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Audit Log Table */}
      <AuditLogTable />
    </div>
  );
}