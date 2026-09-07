"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  CheckCircle2,
  HardDrive,
  Image as ImageIcon,
  Sparkles,
  Upload,
  FileImage,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getMedia } from "@/lib/api/media";
import { Skeleton } from "@/components/ui/skeleton";

export function MediaStatusWidget() {
  const t = useTranslations("admin.dashboard");
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "media", "latest"],
    queryFn: () => getMedia({ page: 1, limit: 3 }),
  });

  const mediaItems = data?.items ?? [];

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 h-full relative overflow-hidden group">
      {/* Subtle coastal ambient glow */}
      <div className="absolute -top-12 -right-12 size-32 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3.5 relative z-10">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
            <ImageIcon className="size-4.5" />
          </span>
          <div>
            <h3 className="text-base font-bold font-heading text-foreground">
              {t("mediaWidget.title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("mediaWidget.subtitle")}
            </p>
          </div>
        </div>

        <Link
          href="/admin/media"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline shrink-0"
        >
          <span>{t("mediaWidget.libraryLink")}</span>
          <ArrowUpRight className="size-3.5 rtl:rotate-0 ltr:rotate-90" />
        </Link>
      </div>

      {/* Media Content Body */}
      <div className="space-y-3.5 flex-1 flex flex-col justify-between relative z-10">
        {/* Recent Assets Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
            <span>{t("mediaWidget.latestUploads")}</span>
            {data?.total !== undefined && (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full">
                {t("mediaWidget.assetsCount", { count: data.total })}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
          ) : mediaItems.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {mediaItems.slice(0, 3).map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group/thumb relative aspect-square rounded-xl overflow-hidden border border-border/60 bg-muted/40 hover:border-amber-500/50 transition-all block"
                  title={item.alt || t("mediaWidget.thumbnailFallbackTitle")}
                >
                  <img
                    src={item.url}
                    alt={item.alt || t("mediaWidget.thumbnailFallbackAlt")}
                    className="size-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                    <ArrowUpRight className="size-3.5 text-white" />
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 py-3.5 px-3 text-center space-y-1">
              <FileImage className="size-5 mx-auto text-muted-foreground/60" />
              <p className="text-[11px] text-muted-foreground">
                {t("mediaWidget.emptyRepo")}
              </p>
            </div>
          )}
        </div>

        {/* Specs & Capabilities Cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border/50 bg-muted/20 p-2.5 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
              <Sparkles className="size-3 text-amber-500" />
              <span>{t("mediaWidget.supportedFormats")}</span>
            </span>
            <p className="text-xs font-bold text-foreground">WebP, PNG, JPEG</p>
          </div>

          <div className="rounded-xl border border-border/50 bg-muted/20 p-2.5 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
              <HardDrive className="size-3 text-sky-500" />
              <span>{t("mediaWidget.maxFileSizeLabel")}</span>
            </span>
            <p className="text-xs font-bold text-foreground">{t("mediaWidget.maxFileSizeValue")}</p>
          </div>
        </div>

        {/* Automatic Processing Feature Banner */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-2.5 text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span>{t("mediaWidget.autoProcessing")}</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {t("mediaWidget.autoProcessingHint")}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-border/40 flex flex-col gap-2 relative z-10">
        <Link
          href="/studio/media"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold py-2 px-3 transition-colors"
        >
          <Upload className="size-3.5" />
          <span>{t("mediaWidget.uploadAction")}</span>
        </Link>
        <Link
          href="/admin/media"
          className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
        >
          <span>{t("mediaWidget.manageAll")}</span>
        </Link>
      </div>
    </div>
  );
}
