import type { LucideIcon } from "lucide-react";
import { ArrowUpLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  badge?: {
    text: string;
    variant?: "neutral" | "warning" | "success" | "danger" | "primary";
  };
  href?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  iconColor = "text-primary",
  iconBg = "bg-primary/10",
  badge,
  href,
  className,
}: StatCardProps) {
  const t = useTranslations("admin.dashboard");
  const badgeStyles = {
    neutral: "bg-muted text-muted-foreground border-border/60",
    primary: "bg-primary/10 text-primary border-primary/20",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25 font-bold",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    danger: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25 font-bold",
  };

  const cardContent = (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-5 sm:p-6 transition-all duration-200 hover:border-primary/40 hover:shadow-xs",
        href && "cursor-pointer hover:bg-card/80",
        className,
      )}
    >
      {/* Top row: Icon + Label + Badge / Arrow */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground truncate">
            {label}
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold sm:font-extrabold tracking-tight font-heading text-foreground">
              {value}
            </span>
          </div>
        </div>

        {Icon && (
          <div
            className={cn(
              "size-10 sm:size-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
              iconBg,
            )}
          >
            <Icon className={cn("size-5 sm:size-5.5", iconColor)} />
          </div>
        )}
      </div>

      {/* Bottom row: Subtitle and Badge / Navigation arrow */}
      <div className="mt-3.5 pt-3 border-t border-border/40 flex items-center justify-between gap-2 text-xs">
        {subtitle ? (
          <span className="text-muted-foreground/80 truncate text-[11px] sm:text-xs">
            {subtitle}
          </span>
        ) : (
          <span className="opacity-0">-</span>
        )}

        {badge ? (
          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs border shrink-0",
              badgeStyles[badge.variant ?? "neutral"],
            )}
          >
            {badge.text}
          </span>
        ) : href ? (
          <span className="inline-flex items-center gap-0.5 text-primary text-[11px] sm:text-xs font-semibold group-hover:underline shrink-0">
            <span>{t("browse")}</span>
            <ArrowUpLeft className="size-3 rtl:rotate-0 ltr:rotate-90 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        ) : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <a href={href} className="block h-full">
        {cardContent}
      </a>
    );
  }

  return cardContent;
}
