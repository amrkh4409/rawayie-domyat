"use client";

import { PenTool } from "lucide-react";
import { useTranslations } from "next-intl";

import { BrandLogo } from "@/components/shared/brand-logo";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import type { NavMode } from "../nav-config";

interface NavBrandProps {
  mode: NavMode;
  className?: string;
  /** Hide the wordmark below `sm` (logo only). */
  collapseName?: boolean;
  /** Optional element rendered under the wordmark (editorial tagline). */
  subline?: React.ReactNode;
  logoClassName?: string;
  nameClassName?: string;
}

/** Logo + wordmark (site) or the studio mark (studio). */
export function NavBrand({
  mode,
  className,
  collapseName = true,
  subline,
  logoClassName,
  nameClassName,
}: NavBrandProps) {
  const siteT = useTranslations("site");
  const studioT = useTranslations("studio.nav");

  if (mode === "studio") {
    return (
      <Link
        href="/studio"
        className={cn(
          "group flex shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
          className,
        )}
      >
        <span
          className={cn(
            "grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_-6px] shadow-primary/60 transition-transform duration-500 ease-out group-hover:rotate-[-8deg] group-hover:scale-105",
            logoClassName,
          )}
        >
          <PenTool className="size-4" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight text-start">
          <span
            className={cn(
              "font-heading text-sm font-extrabold tracking-tight text-foreground sm:text-base",
              nameClassName,
            )}
          >
            {studioT("studio")}
          </span>
          <span
            className="hidden text-[10px] font-semibold text-muted-foreground sm:block"
            translate="no"
          >
            {siteT("name")}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/"
      aria-label={siteT("name")}
      className={cn(
        "group flex shrink-0 items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        className,
      )}
    >
      <BrandLogo
        size="md"
        alt=""
        priority
        className={cn(
          "transition-transform duration-500 ease-out group-hover:scale-105",
          logoClassName,
        )}
      />
      <span className="flex flex-col leading-tight text-start">
        <span
          className={cn(
            "font-heading text-lg font-bold tracking-tight text-foreground",
            collapseName && "hidden sm:inline",
            nameClassName,
          )}
          translate="no"
        >
          {siteT("name")}
        </span>
        {subline}
      </span>
    </Link>
  );
}

