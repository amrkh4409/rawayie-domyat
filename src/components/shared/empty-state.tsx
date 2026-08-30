import type { LucideIcon } from "lucide-react";
import { type ReactNode } from "react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Render any interactive element (e.g. a Button wired by a client caller). */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-dashed border-border/70 bg-card/40 p-8 sm:p-12 flex flex-col items-center justify-center text-center backdrop-blur-xs",
        className,
      )}
    >
      {/* Soft circular aura background */}
      <div className="absolute inset-0 m-auto size-48 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

      <div className="relative z-10 size-16 sm:size-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs mb-4">
        <Icon className="size-8 sm:size-10 stroke-[1.75]" aria-hidden />
      </div>

      <h3 className="relative z-10 text-lg sm:text-xl font-bold tracking-tight text-foreground font-heading">
        {title}
      </h3>

      {description ? (
        <p className="relative z-10 mt-2 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
      ) : null}

      {action ? <div className="relative z-10 mt-6">{action}</div> : null}
    </div>
  );
}
