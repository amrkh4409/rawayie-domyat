import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { dirFor, routing } from "@/i18n/routing";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const siteT = await getTranslations("site");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="heading text-5xl">{t("welcome")}</h1>
      <p className="text-lg text-muted-foreground">{siteT("tagline")}</p>
      <p className="max-w-prose text-muted-foreground">{t("description")}</p>
      <p className="text-sm text-muted-foreground">
        {t("activeLocale")}: <code>{locale}</code> ·{" "}
        <code>{dirFor(locale)}</code>
      </p>
      <LocaleSwitcher />
    </main>
  );
}
