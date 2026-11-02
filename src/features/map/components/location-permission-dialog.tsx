"use client";

import { AlertTriangle, MapPinOff, NavigationOff, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { LocationErrorCode } from "@/features/places/hooks/use-user-location";

interface LocationPermissionDialogProps {
  isOpen: boolean;
  errorCode?: LocationErrorCode | null;
  onRetry: () => void;
  onClose: () => void;
  isRetrying?: boolean;
}

export function LocationPermissionDialog({
  isOpen,
  errorCode = "PERMISSION_DENIED",
  onRetry,
  onClose,
  isRetrying = false,
}: LocationPermissionDialogProps) {
  const t = useTranslations("map");

  if (!isOpen) return null;

  const isPermissionDenied = errorCode === "PERMISSION_DENIED";
  const isGpsDisabled = errorCode === "POSITION_UNAVAILABLE";

  const title = t("locationRequiredTitle");

  const message = isPermissionDenied
    ? t("locationPermissionDenied")
    : isGpsDisabled
      ? t("locationGpsDisabled")
      : t("locationUnavailable");

  const tip = isPermissionDenied
    ? t("locationPermissionDeniedTip")
    : isGpsDisabled
      ? t("locationGpsDisabledTip")
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-dialog-title"
      aria-describedby="location-dialog-description"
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
                isPermissionDenied
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                  : "bg-destructive/15 text-destructive border-destructive/30",
              )}
            >
              {isPermissionDenied ? (
                <MapPinOff className="size-5" />
              ) : (
                <NavigationOff className="size-5" />
              )}
            </div>

            <div className="flex flex-col gap-1">
              <h3
                id="location-dialog-title"
                className="text-base font-bold text-foreground leading-snug"
              >
                {title}
              </h3>
              <span className="text-xs text-muted-foreground font-medium">
                {isPermissionDenied ? t("directions") : t("gpsRequired")}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md transition-colors cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Description Body */}
        <div id="location-dialog-description" className="flex flex-col gap-2.5">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {message}
          </p>

          {tip && (
            <div className="flex items-start gap-2 rounded-2xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground/90">
              <AlertTriangle className="size-4 text-primary shrink-0 mt-0.5" />
              <span className="leading-snug">{tip}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/80 transition-all cursor-pointer shadow-none"
          >
            {t("close")}
          </button>

          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-none disabled:opacity-50"
          >
            <RotateCcw className={cn("size-3.5", isRetrying && "animate-spin")} />
            <span>{isRetrying ? t("calculatingRoute") : t("tryAgain")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

