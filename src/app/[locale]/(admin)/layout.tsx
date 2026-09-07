import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { requireMinRole } from "@/lib/auth/require-role";
import { AdminSidebar } from "@/features/dashboard/components/admin-sidebar";
import { AdminHeader } from "@/features/dashboard/components/admin-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return {
    title: {
      template: `%s | ${t("panel")}`,
      default: t("panel"),
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const path = locale === "en" ? "/en/admin/dashboard" : "/admin/dashboard";
  const user = await requireMinRole("EDITOR", path, locale);

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/20">
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-0 h-screen">
          <AdminSidebar role={user.role} className="h-full w-64" />
        </div>
      </div>

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader />
        <main className="flex-1 w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}