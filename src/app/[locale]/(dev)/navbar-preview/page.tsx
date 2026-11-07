import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";
import { NavbarPreviewClient } from "./_preview-client";

export const metadata: Metadata = {
  title: "Navbar Redesign Preview | مختبر مظهر شريط التنقل",
  robots: {
    index: false,
    follow: false,
  },
};

interface NavbarPreviewPageProps {
  params: Promise<{ locale: string }>;
}

export default async function NavbarPreviewPage({
  params,
}: NavbarPreviewPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return <NavbarPreviewClient />;
}

