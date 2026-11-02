"use client";

import { AlertTriangle, NavigationOff, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type StopDirectionsTrigger = "BUTTON" | "GPS_LOST";

interface StopDirectionsDialogProps {
  isOpen: boolean;
  trigger: StopDirectionsTrigger;
  destinationName?: string;
  onConfirmStop: () => void;
  onKeepDirections: () => void;
}

export function StopDirectionsDialog({
  isOpen,
  trigger,
  destinationName,
  onConfirmStop,
  onKeepDirections,
}: StopDirectionsDialogProps) {
  const t = useTranslations("map");

  if (!isOpen) return null;

  const isGpsLost = trigger === "GPS_LOST";
  const title = t("stopDirectionsTitle");
  const message = isGpsLost
    ? t("stopDirectionsGpsLostPrompt")
    : t("stopDirectionsButtonPrompt");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-directions-dialog-title"
      aria-describedby="stop-directions-dialog-description"
    >
      <div
        className={cn(
          "pointer-events-auto flex flex-col gap-4 rounded-3xl border border-white/20 dark:border-white/10 bg-background/95 p-5 sm:p-6 shadow-2xl backdrop-blur-2xl w-full max-w-sm sm:max-w-md animate-in zoom-in-95 duration-200",
        )}
      >
        {/* Header Icon + Title + Close */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-2xl border shadow-none",
                isGpsLost
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                  : "bg-destructive/15 text-destructive border-destructive/30",
              )}
            >
              {isGpsLost ? (
                <AlertTriangle className="size-5" />
              ) : (
                <NavigationOff className="size-5" />
              )}
            </div>

            <div className="flex flex-col gap-1">
              <h3
                id="stop-directions-dialog-title"
                className="text-base font-bold text-foreground leading-snug"
              >
                {title}
              </h3>
              {destinationName && (
                <span className="text-xs text-muted-foreground font-medium truncate max-w-[200px] sm:max-w-[260px]">
                  {destinationName}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onKeepDirections}
            aria-label={t("close")}
            className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md transition-colors cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Description Body */}
        <div id="stop-directions-dialog-description" className="flex flex-col gap-2.5">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onKeepDirections}
            className="flex-1 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/80 transition-all cursor-pointer shadow-none"
          >
            {t("keepDirections")}
          </button>

          <button
            type="button"
            onClick={onConfirmStop}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-destructive/40 bg-destructive px-4 py-2.5 text-xs font-bold text-destructive-foreground hover:bg-destructive/90 transition-all cursor-pointer shadow-none"
          >
            <NavigationOff className="size-3.5" />
            <span>{t("stopDirectionsConfirm")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

