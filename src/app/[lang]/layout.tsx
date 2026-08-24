import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { dirFor, isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { cairoSans, latinFallback } from "@/lib/fonts";
import { AppProviders } from "../providers";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const dictionary = await getDictionary(lang);

  return {
    title: {
      default: dictionary.site.name,
      template: `%s · ${dictionary.site.name}`,
    },
    description: dictionary.site.tagline,
  };
}

export default async function LangLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html
      lang={lang}
      dir={dirFor(lang)}
      className={`h-full antialiased ${cairoSans.variable} ${latinFallback.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <AppProviders locale={lang}>{children}</AppProviders>
      </body>
    </html>
  );
}
