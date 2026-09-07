import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { requireMinRole } from "@/lib/auth/require-role";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio.nav");
  return {
    title: {
      template: `%s | ${t("studio")}`,
      default: t("studio"),
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

/**
 * M6 — the author studio: AUTHOR+ only (mirrors the backend @MinRole(AUTHOR)
 * guard; §2.1/§5). The real locale is threaded into requireMinRole so BOTH
 * redirect targets (login?next=… and /403) render in the caller's language —
 * this closes out the M4 note (`require-role.ts`: "the locale param should
 * come from the calling layout's params.locale").
 */
export default async function StudioLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  await requireMinRole("AUTHOR", "/studio", locale);

  return <div className="min-h-screen w-full"><main className="w-full">{children}</main></div>;
}