"use client";

import { AlertTriangle, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  isOpen: boolean;
  type?: "unsaved" | "delete";
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
}

export function ConfirmDialog({
  isOpen,
  type = "unsaved",
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isDestructive = false,
}: ConfirmDialogProps) {
  const t = useTranslations("map");

  if (!isOpen) return null;

  const defaultTitle =
    type === "unsaved" ? t("unsavedChangesTitle") : t("deletePlace");
  const defaultMessage =
    type === "unsaved" ? t("unsavedChangesMessage") : t("deletePlaceConfirm");
  const defaultConfirmLabel =
    type === "unsaved" ? t("discardChanges") : t("deletePlace");
  const defaultCancelLabel =
    type === "unsaved" ? t("continueEditing") : t("close");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className={cn(
          "pointer-events-auto flex flex-col gap-4 rounded-3xl border border-white/20 dark:border-white/10 bg-background/95 p-5 sm:p-6 shadow-2xl backdrop-blur-2xl w-full max-w-sm sm:max-w-md animate-in zoom-in-95 duration-200",
        )}
        role="alertdialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-2xl border shadow-none",
                isDestructive || type === "delete"
                  ? "bg-destructive/15 text-destructive border-destructive/30"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
              )}
            >
              {isDestructive || type === "delete" ? (
                <Trash2 className="size-5" />
              ) : (
                <AlertTriangle className="size-5" />
              )}
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <h3 className="font-bold font-heading text-base text-foreground leading-snug">
                {title || defaultTitle}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {message || defaultMessage}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label={t("close")}
            className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md transition-colors cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/80 transition-all cursor-pointer shadow-none"
          >
            {cancelLabel || defaultCancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              "flex-1 rounded-2xl px-4 py-2.5 text-xs font-bold text-white shadow-none transition-all cursor-pointer",
              isDestructive || type === "delete"
                ? "bg-destructive hover:bg-destructive/90"
                : "bg-amber-600 hover:bg-amber-700",
            )}
          >
            {confirmLabel || defaultConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
