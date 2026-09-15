"use client";

import { Plus, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

interface MapAuthorActionsProps {
  className?: string;
}

const AUTHOR_ROLES = ["AUTHOR", "EDITOR", "ADMIN", "SUPER_ADMIN"];

export function MapAuthorActions({ className }: MapAuthorActionsProps) {
  const t = useTranslations("map");
  const { user } = useSession();

  if (!user || !AUTHOR_ROLES.includes(user.role)) {
    return null;
  }

  return (
    <div
      className={cn(
        "pointer-events-auto flex items-center gap-2 rounded-2xl border border-primary/30 bg-background/70 p-1.5 shadow-none backdrop-blur-xl transition-all z-20",
        className,
      )}
    >
      <div className="flex items-center gap-1.5 px-2 text-xs font-bold text-primary">
        <ShieldCheck className="size-3.5" />
        <span className="hidden sm:inline">{t("authorBadge")}</span>
      </div>

      <Link
        href="/studio/places/new"
        title={t("suggestPlaceHint")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/90 px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-none backdrop-blur-md hover:bg-primary transition-all hover:scale-102 cursor-pointer"
      >
        <Plus className="size-3.5" />
        <span>{t("suggestPlace")}</span>
      </Link>
    </div>
  );
}
