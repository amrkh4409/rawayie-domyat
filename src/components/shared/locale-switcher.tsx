"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface LocaleSwitcherProps {
  className?: string;
  variant?: "default" | "compact";
}

export function LocaleSwitcher({ className, variant = "default" }: LocaleSwitcherProps) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("home");

  const targetLocale = locale === "ar" ? "en" : "ar";
  const targetLabel = locale === "ar" ? "EN" : "عربي";
  const fullLabel = locale === "ar" ? "English" : "العربية";
  const switchTitle = t("switchLocale");

  const handleSwitch = () => {
    router.push(pathname, { locale: targetLocale });
  };

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={handleSwitch}
        aria-label={switchTitle}
        title={switchTitle}
        className={cn(
          "inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full bg-accent text-accent-foreground font-sans transition-colors hover:bg-accent/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40",
          className,
        )}
      >
        <Globe size={15} className="text-primary" />
        <span className="sr-only">{switchTitle}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSwitch}
      aria-label={switchTitle}
      title={switchTitle}
      className={cn(
        "inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-bold text-accent-foreground font-sans transition-colors hover:bg-accent/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40",
        className,
      )}
    >
      <Globe size={14} className="text-primary shrink-0" />
      <span className="font-sans font-bold leading-none">
        {targetLabel}
      </span>
      <span className="sr-only">{fullLabel}</span>
    </button>
  );
}
