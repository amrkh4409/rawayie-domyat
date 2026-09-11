import type { Metadata } from "next";
import Script from "next/script";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { dirFor, routing } from "@/i18n/routing";
import { cairoSans, latinFallback } from "@/lib/fonts";
import { getServerSession } from "@/lib/auth/session";
import { Toaster } from "@/components/ui/sonner";
import { A11yRouteAnnouncer } from "@/components/shared/a11y-route-announcer";
import { CookieConsent } from "@/components/shared/cookie-consent";

import { AppProviders } from "../providers";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "site" });

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "https://rawayadomyat.com",
    ),
    title: {
      default: t("name"),
      template: `%s · ${t("name")}`,
    },
    description: t("tagline"),
    verification: {
      google: "7GMu47S4smR2oWN-RRTagjqN7zT-Y18Pjoz_5QCRKgo",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const initialUser = await getServerSession();

  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={`h-full antialiased ${cairoSans.variable} ${latinFallback.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script async src="/theme-bootstrap.js" />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-CY4X1P1ZD8"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-CY4X1P1ZD8');
          `}
        </Script>
        <NextIntlClientProvider>
          <AppProviders initialUser={initialUser}>
            <A11yRouteAnnouncer />
            {children}
            <CookieConsent />
            <Toaster />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
