"use client";

import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("home");

  return (
    <button
      type="button"
      onClick={() => {
        router.push(pathname, { locale: locale === "ar" ? "en" : "ar" });
      }}
      className="text-primary underline"
    >
      {t("switchLocale")}
    </button>
  );
}
