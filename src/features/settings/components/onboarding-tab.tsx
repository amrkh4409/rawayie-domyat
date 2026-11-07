"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  MessageSquareHeart,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { CommunityGroup } from "@/types/api/settings";
import { useUpdateAdminSettings } from "../hooks/use-settings";
import { PlatformIcon } from "./platform-icons";

interface OnboardingTabProps {
  settings: Record<string, any>;
  primaryGroup?: CommunityGroup | null;
  onOpenPreview?: () => void;
}

export function OnboardingTab({
  settings = {},
  primaryGroup,
  onOpenPreview,
}: OnboardingTabProps) {
  const t = useTranslations("admin.settings.onboarding");
  const modalT = useTranslations("auth.communityModal");
  const commonT = useTranslations("common");
  const updateMutation = useUpdateAdminSettings();

  const [enabled, setEnabled] = useState(true);
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [previewLocale, setPreviewLocale] = useState<"ar" | "en">("ar");
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setEnabled(settings.community_modal_enabled ?? true);
    setTitleAr(settings.community_modal_title_ar ?? "");
    setTitleEn(settings.community_modal_title_en ?? "");
    setDescAr(settings.community_modal_desc_ar ?? "");
    setDescEn(settings.community_modal_desc_en ?? "");
  }, [settings]);

  const handleSave = async () => {
    await updateMutation.mutateAsync({
      settings: {
        community_modal_enabled: enabled,
        community_modal_title_ar: titleAr.trim(),
        community_modal_title_en: titleEn.trim(),
        community_modal_desc_ar: descAr.trim(),
        community_modal_desc_en: descEn.trim(),
      },
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const previewTitle =
    previewLocale === "ar"
      ? titleAr || modalT("title")
      : titleEn || "Welcome to Damietta Community!";

  const previewDesc =
    previewLocale === "ar"
      ? descAr || modalT("description")
      : descEn ||
        "Your account was created successfully! Join our official Facebook group to connect and stay updated.";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border/70">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="size-4 text-primary" />
            <h2 className="text-base sm:text-lg font-bold font-heading text-foreground">
              {t("tabTitle")}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t("tabDescription")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onOpenPreview && (
            <Button
              type="button"
              variant="outline"
              onClick={onOpenPreview}
              className="gap-2 rounded-xl text-xs sm:text-sm font-semibold"
            >
              <Eye className="size-4 text-primary" />
              <span>{t("openFullModal") ?? "معاينة النافذة كاملة"}</span>
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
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
                <span>{updateMutation.isPending ? commonT("saving") : t("saveChanges")}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Controls Column (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Activation Card */}
          <div className="p-5 rounded-2xl bg-card border border-border/70 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Label className="text-base font-bold text-foreground cursor-pointer">
                    {t("enableModalTitle")}
                  </Label>
                  <Badge variant={enabled ? "default" : "secondary"} className="text-[10px]">
                    {enabled ? (t("active") ?? "مفعل") : (t("disabled") ?? "معطل")}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("enableModalDesc")}
                </p>
              </div>
              <Switch
                checked={enabled}
                onCheckedChange={setEnabled}
                aria-label={t("enableModalTitle")}
              />
            </div>
          </div>

          {/* Bilingual Text Customization */}
          <div className="space-y-4">
            {/* Arabic Fields */}
            <div className="p-5 rounded-2xl bg-card border border-border/70 space-y-3.5">
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <h3 className="text-sm font-bold text-foreground">
                  {t("arabicContent")}
                </h3>
                <span className="text-[10px] font-mono text-muted-foreground">AR</span>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">{t("customTitle")}</Label>
                <Input
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  placeholder={t("titleArPlaceholder")}
                  dir="rtl"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">{t("customDescription")}</Label>
                <Textarea
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder={t("descArPlaceholder")}
                  dir="rtl"
                  rows={3}
                  className="resize-none rounded-xl"
                />
              </div>
            </div>

            {/* English Fields */}
            <div className="p-5 rounded-2xl bg-card border border-border/70 space-y-3.5">
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <h3 className="text-sm font-bold text-foreground">
                  {t("englishContent")}
                </h3>
                <span className="text-[10px] font-mono text-muted-foreground">EN</span>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">{t("customTitle")}</Label>
                <Input
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder={t("titleEnPlaceholder")}
                  dir="ltr"
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">{t("customDescription")}</Label>
                <Textarea
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder={t("descEnPlaceholder")}
                  dir="ltr"
                  rows={3}
                  className="resize-none rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Interactive Preview Column (5 cols) */}
        <div className="lg:col-span-5 space-y-3 sticky top-20">
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Eye className="size-3.5 text-primary" />
              <span>{t("livePreviewTitle") ?? "معاينة حية لشكل النافذة"}</span>
            </div>
            {/* Locale switcher for preview */}
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/50">
              <button
                type="button"
                onClick={() => setPreviewLocale("ar")}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                  previewLocale === "ar"
                    ? "bg-background text-foreground border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setPreviewLocale("en")}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                  previewLocale === "en"
                    ? "bg-background text-foreground border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Interactive Modal Card Mockup */}
          <div
            className="rounded-2xl border-2 border-border/80 bg-card overflow-hidden space-y-4"
            dir={previewLocale === "ar" ? "rtl" : "ltr"}
          >
            {/* Mock Header Banner */}
            <div className="relative h-20 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-4 flex items-center gap-3 border-b border-border/60">
              <div className="size-10 rounded-xl bg-gradient-to-tr from-primary to-primary/80 text-primary-foreground flex items-center justify-center border border-primary/30 shrink-0">
                <Sparkles className="size-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1">
                  <CheckCircle2 className="size-2.5" />
                  <span>{previewLocale === "ar" ? "تم إنشاء الحساب بنجاح" : "Account Created"}</span>
                </span>
                <h4 className="text-sm font-bold text-foreground truncate">
                  {previewTitle}
                </h4>
              </div>
            </div>

            {/* Mock Body */}
            <div className="p-4 space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {previewDesc}
              </p>

              {/* Primary Group Highlight */}
              {primaryGroup ? (
                <div className="rounded-xl border border-primary/30 bg-primary/[0.03] p-3 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <PlatformIcon platform={primaryGroup.platform} className="size-4 fill-current" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground block truncate">
                        {primaryGroup.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground block truncate">
                        {primaryGroup.description || (previewLocale === "ar" ? "المجتمع الرسمي" : "Official Community")}
                      </span>
                    </div>
                  </div>

                  <div className="w-full py-2 px-3 rounded-lg bg-blue-600 text-white text-xs font-bold text-center flex items-center justify-center gap-1.5 border border-blue-700/50">
                    <PlatformIcon platform={primaryGroup.platform} className="size-3.5 fill-current" />
                    <span>{previewLocale === "ar" ? "انضم إلى جروب الفيسبوك الآن" : "Join Facebook Group Now"}</span>
                    <ExternalLink className="size-3 opacity-80" />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                  {previewLocale === "ar" ? "لم يتم تعيين مجتمع رئيسي بعد" : "No primary community group configured"}
                </div>
              )}

              <div className="pt-2 border-t border-border/50 flex justify-end">
                <span className="text-[11px] font-bold text-primary px-3 py-1 rounded-lg bg-primary/10">
                  {previewLocale === "ar" ? "المتابعة إلى الموقع ←" : "Continue to Website →"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
