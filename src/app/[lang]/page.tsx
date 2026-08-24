import { notFound } from "next/navigation";

import { dirFor, isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dictionary = await getDictionary(lang);
  const otherLocale: Locale = lang === "ar" ? "en" : "ar";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-4xl font-bold">{dictionary.home.welcome}</h1>
      <p className="text-lg text-muted-foreground">{dictionary.site.tagline}</p>
      <p className="max-w-prose text-muted-foreground">
        {dictionary.home.description}
      </p>
      <p className="text-sm text-muted-foreground">
        {dictionary.home.activeLocale}: <code>{lang}</code> ·{" "}
        <code>{dirFor(lang)}</code>
      </p>
      <a href={`/${otherLocale}`} className="text-primary underline">
        {dictionary.home.switchLocale}
      </a>
    </main>
  );
}
