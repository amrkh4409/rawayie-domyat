import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Shield } from "lucide-react";

import { UserTable } from "@/features/users/components/user-table";
import { requireMinRole } from "@/lib/auth/require-role";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("users") };
}

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // ADMIN+ — §7.1/§25; the (admin) layout already gates the shell at EDITOR.
  await requireMinRole(
    "ADMIN",
    locale === "en" ? "/en/admin/users" : "/admin/users",
    locale,
  );
  const t = await getTranslations("admin.users");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-indigo-500/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
        <div className="absolute top-0 end-0 size-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <Shield className="size-3.5" />
              <span>{t("badge")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
              {t("description")}
            </p>
          </div>
        </div>
      </div>

      {/* Main Users Directory Surface */}
      <UserTable />
    </div>
  );
}