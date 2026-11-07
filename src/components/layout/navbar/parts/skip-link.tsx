"use client";

import { useTranslations } from "next-intl";

/** Keyboard "skip to content" link — shared by every navbar look. */
export function SkipLink({ targetId = "main" }: { targetId?: string }) {
  const t = useTranslations("common");
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary focus:shadow-lg focus:ring-2 focus:ring-primary"
    >
      {t("skipToContent")}
    </a>
  );
}

