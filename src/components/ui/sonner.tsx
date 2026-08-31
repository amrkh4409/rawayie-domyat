"use client";

import { useTheme } from "@/providers/theme-provider";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Info,
  Loader2,
} from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      closeButton
      gap={8}
      offset={16}
      icons={{
        success: (
          <div className="size-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="size-4 stroke-[2.5]" />
          </div>
        ),
        info: (
          <div className="size-8 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Info className="size-4 stroke-[2.5]" />
          </div>
        ),
        warning: (
          <div className="size-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="size-4 stroke-[2.5]" />
          </div>
        ),
        error: (
          <div className="size-8 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive flex items-center justify-center shrink-0">
            <AlertOctagon className="size-4 stroke-[2.5]" />
          </div>
        ),
        loading: (
          <div className="size-8 rounded-xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
            <Loader2 className="size-4 animate-spin stroke-[2.5]" />
          </div>
        ),
      }}
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--card-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "1rem",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "group toast font-sans rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-xl shadow-black/8 dark:shadow-black/35 p-3.5 ps-3.5 pe-11 gap-3 text-foreground text-xs sm:text-sm font-medium transition-all",
          title: "font-bold text-xs sm:text-sm text-foreground mx-2 tracking-tight",
          description: "text-xs text-muted-foreground leading-relaxed mt-0.5",
          actionButton:
            "rounded-xl font-bold bg-primary text-primary-foreground text-xs px-3.5 py-1.5 shadow-2xs hover:bg-primary/90 transition-colors",
          cancelButton:
            "rounded-xl font-semibold bg-muted text-muted-foreground text-xs px-3.5 py-1.5 hover:bg-muted/80 hover:text-foreground transition-colors",
          success:
            "!border-emerald-500/30 !bg-card/95 ring-1 ring-emerald-500/15",
          error:
            "!border-destructive/30 !bg-card/95 ring-1 ring-destructive/15",
          warning:
            "!border-amber-500/30 !bg-card/95 ring-1 ring-amber-500/15",
          info:
            "!border-sky-500/30 !bg-card/95 ring-1 ring-sky-500/15",
          closeButton:
            "!size-6.5 !rounded-lg !border-transparent !bg-muted/50 hover:!bg-accent !text-muted-foreground hover:!text-foreground flex items-center justify-center transition-all opacity-70 hover:opacity-100",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
