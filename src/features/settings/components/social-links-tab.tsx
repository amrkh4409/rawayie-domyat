"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Check,
  ExternalLink,
  Eye,
  Globe,
  Radio,
  Save,
  Share2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { SocialLink } from "@/types/api/settings";
import { useUpsertSocialLinks } from "../hooks/use-settings";
import { PlatformIcon } from "./platform-icons";
import { BrandLogo } from "@/components/shared/brand-logo";

interface SocialRowState {
  platform: string;
  url: string;
  isActive: boolean;
}

const DEFAULT_PLATFORMS = [
  { platform: "FACEBOOK", defaultUrl: "https://facebook.com/", colorClass: "text-blue-600 bg-blue-600/10 border-blue-600/20" },
  { platform: "INSTAGRAM", defaultUrl: "https://instagram.com/", colorClass: "text-pink-600 bg-pink-600/10 border-pink-600/20" },
  { platform: "X", defaultUrl: "https://x.com/", colorClass: "text-zinc-800 dark:text-zinc-200 bg-zinc-800/10 border-zinc-800/20" },
  { platform: "YOUTUBE", defaultUrl: "https://youtube.com/", colorClass: "text-red-600 bg-red-600/10 border-red-600/20" },
  { platform: "TIKTOK", defaultUrl: "https://tiktok.com/@", colorClass: "text-teal-600 bg-teal-600/10 border-teal-600/20" },
  { platform: "LINKEDIN", defaultUrl: "https://linkedin.com/company/", colorClass: "text-sky-700 bg-sky-700/10 border-sky-700/20" },
  { platform: "WHATSAPP", defaultUrl: "https://wa.me/", colorClass: "text-emerald-600 bg-emerald-600/10 border-emerald-600/20" },
];

export function SocialLinksTab({
  links = [],
}: {
  links: SocialLink[];
}) {
  const t = useTranslations("admin.settings.social");
  const siteT = useTranslations("site");
  const commonT = useTranslations("common");
  const upsertMutation = useUpsertSocialLinks();
  const [rows, setRows] = useState<SocialRowState[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const linkMap = new Map<string, SocialLink>();
    for (const link of links) {
      linkMap.set(link.platform.toUpperCase(), link);
    }

    const initialRows: SocialRowState[] = DEFAULT_PLATFORMS.map((def) => {
      const existing = linkMap.get(def.platform);
      return {
        platform: def.platform,
        url: existing ? existing.url : "",
        isActive: existing ? existing.isActive : false,
      };
    });

    setRows(initialRows);
  }, [links]);

  const handleChangeUrl = (platform: string, url: string) => {
    setRows((prev) =>
      prev.map((r) => (r.platform === platform ? { ...r, url } : r)),
    );
    setIsSaved(false);
  };

  const handleToggleActive = (platform: string, isActive: boolean) => {
    setRows((prev) =>
      prev.map((r) => (r.platform === platform ? { ...r, isActive } : r)),
    );
    setIsSaved(false);
  };

  const handleSave = async () => {
    await upsertMutation.mutateAsync({
      links: rows.map((r, idx) => ({
        platform: r.platform,
        url: r.url.trim(),
        isActive: r.isActive,
        order: idx,
      })),
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const activeRows = rows.filter((r) => r.isActive && r.url.trim().length > 0);

  return (
    <div className="space-y-6">
      {/* Top Header & Save Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border/70">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Share2 className="size-4 text-primary" />
            <h2 className="text-base sm:text-lg font-bold font-heading text-foreground">
              {t("tabTitle")}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t("tabDescription")}
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={upsertMutation.isPending}
          className="gap-2 shrink-0 min-w-[130px] rounded-xl font-bold"
        >
          {isSaved ? (
            <>
              <Check className="size-4 text-emerald-400" />
              <span>{t("saved")}</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>{upsertMutation.isPending ? commonT("saving") : t("saveChanges")}</span>
            </>
          )}
        </Button>
      </div>

      {/* Real-time Live Footer Preview Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-card via-card to-background border border-border/80 space-y-3">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/50">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <div className="size-6 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Eye className="size-3.5" />
            </div>
            <span>{t("footerPreviewTitle") ?? "معاينة شريط التواصل في الفوتر (مباشر)"}</span>
          </div>
          <Badge variant="outline" className="text-[10px] gap-1.5 font-mono">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{activeRows.length} {t("visibleInFooter")}</span>
          </Badge>
        </div>

        {/* Live Footer Render Strip */}
        <div className="p-4 rounded-xl bg-card/60 border border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" alt={siteT("name")} className="h-7 w-auto" />
            <span className="text-xs font-bold text-foreground font-heading hidden md:inline">
              {siteT("name")}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center">
            {activeRows.length > 0 ? (
              activeRows.map((r) => (
                <a
                  key={r.platform}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="size-9 rounded-xl border border-border/70 bg-card/90 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all group"
                  title={r.platform}
                >
                  <PlatformIcon platform={r.platform} className="size-4 group-hover:scale-110 transition-transform" />
                </a>
              ))
            ) : (
              <span className="text-xs text-muted-foreground italic">
                {t("noActiveSocials") ?? "قم بتفعيل المنصات وإدخال الروابط لتظهر هنا في الفوتر"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Grid of Platform Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((row) => {
          const config = DEFAULT_PLATFORMS.find((p) => p.platform === row.platform);
          return (
            <div
              key={row.platform}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3.5 ${
                row.isActive
                  ? "bg-card border-primary/50 ring-1 ring-primary/20"
                  : "bg-muted/15 border-border/60 hover:border-border/90 opacity-75 hover:opacity-100"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      config?.colorClass ?? "bg-muted text-foreground"
                    }`}
                  >
                    <PlatformIcon platform={row.platform} className="size-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-foreground block">
                      {t(`platforms.${row.platform.toLowerCase()}`)}
                    </span>
                    <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5 mt-0.5">
                      {row.isActive && (
                        <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                      )}
                      <span>{row.isActive ? t("visibleInFooter") : t("hidden")}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={row.isActive}
                    onCheckedChange={(checked) => handleToggleActive(row.platform, checked)}
                    aria-label={row.platform}
                  />
                </div>
              </div>

              {/* URL Input with Quick Preview Button */}
              <div className="flex items-center gap-2">
                <Input
                  value={row.url}
                  onChange={(e) => handleChangeUrl(row.platform, e.target.value)}
                  placeholder={config?.defaultUrl ?? `https://${row.platform.toLowerCase()}.com/...`}
                  dir="ltr"
                  className="text-xs font-mono rounded-xl bg-background/80"
                />
                {row.url && (
                  <a
                    href={row.url.startsWith("http") ? row.url : `https://${row.url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="size-9 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors shrink-0 bg-background"
                    title={t("testLink") ?? "اختبار الرابط"}
                  >
                    <ExternalLink className="size-4" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
