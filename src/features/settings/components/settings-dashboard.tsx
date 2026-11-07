"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  Eye,
  MessageSquareHeart,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users2,
  XCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminSettings } from "../hooks/use-settings";
import { CommunityGroupsTab } from "./community-groups-tab";
import { SocialLinksTab } from "./social-links-tab";
import { OnboardingTab } from "./onboarding-tab";
import { CommunityWelcomeDialog } from "@/features/auth/components/community-welcome-dialog";
import { PlatformIcon } from "./platform-icons";

export function SettingsDashboard() {
  const t = useTranslations("admin.settings");
  const locale = useLocale();
  const { data, isLoading } = useAdminSettings();
  const [activeTab, setActiveTab] = useState<string>("community");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const communityGroups = data?.communityGroups ?? [];
  const socialLinks = data?.socialLinks ?? [];
  const settings = data?.settings ?? {};

  const primaryGroup =
    communityGroups.find((g) => g.isPrimary) ?? communityGroups[0];
  const activeSocialCount = socialLinks.filter((l) => l.isActive && l.url).length;
  const isModalEnabled = settings.community_modal_enabled ?? true;

  const customTitle =
    locale === "ar"
      ? settings.community_modal_title_ar
      : settings.community_modal_title_en;
  const customDesc =
    locale === "ar"
      ? settings.community_modal_desc_ar
      : settings.community_modal_desc_en;

  return (
    <div className="space-y-6">
      {/* Top Header with Identity & Actions */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="size-10 rounded-2xl bg-gradient-to-tr from-primary/20 via-primary/10 to-transparent border border-primary/20 flex items-center justify-center text-primary">
              <Sliders className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black font-heading tracking-tight text-foreground">
                {t("pageTitle")}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {t("pageDescription")}
              </p>
            </div>
          </div>
        </div>

        {/* Top Action: Test Live Onboarding Modal */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <Button
            onClick={() => setPreviewModalOpen(true)}
            variant="outline"
            className="w-full md:w-auto gap-2 rounded-xl border-primary/30 hover:border-primary/60 hover:bg-primary/5 text-primary font-semibold text-xs sm:text-sm"
          >
            <Eye className="size-4" />
            <span>{t("previewModalBtn") ?? "معاينة شاشة الترحيب"}</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="size-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        </div>
      ) : (
        <>
          {/* Identity & Status Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Primary Channel Metric */}
            <div className="p-4 rounded-2xl bg-card border border-border/70 flex items-center justify-between gap-3 hover:border-primary/30 transition-all">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0 border border-blue-600/20">
                  <PlatformIcon
                    platform={primaryGroup?.platform ?? "FACEBOOK"}
                    className="size-5"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    {t("metrics.primaryGroup") ?? "المجتمع الرئيسي"}
                  </span>
                  <span className="text-sm font-bold text-foreground truncate block">
                    {primaryGroup ? primaryGroup.name : (t("metrics.noneSet") ?? "لم يتم تعيينه")}
                  </span>
                </div>
              </div>
              {primaryGroup && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {t("metrics.active") ?? "مفعل"}
                  </span>
                </div>
              )}
            </div>

            {/* Social Media Channels Metric */}
            <div className="p-4 rounded-2xl bg-card border border-border/70 flex items-center justify-between gap-3 hover:border-primary/30 transition-all">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                  <Share2 className="size-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    {t("metrics.activeSocials") ?? "حسابات التواصل النشطة"}
                  </span>
                  <span className="text-sm font-bold text-foreground block">
                    {activeSocialCount} / {socialLinks.length || 7} {t("metrics.connected") ?? "منصة"}
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="text-xs">
                {activeSocialCount > 0 ? "متصل" : "غير مفعل"}
              </Badge>
            </div>

            {/* Registration Welcome Modal Metric */}
            <div className="p-4 rounded-2xl bg-card border border-border/70 flex items-center justify-between gap-3 hover:border-primary/30 transition-all">
              <div className="flex items-center gap-3">
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    isModalEnabled
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  <MessageSquareHeart className="size-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    {t("metrics.welcomeModal") ?? "نافذة الترحيب"}
                  </span>
                  <span className="text-sm font-bold text-foreground block">
                    {isModalEnabled ? (t("metrics.enabled") ?? "مفعلة للمسجلين") : (t("metrics.disabled") ?? "معطلة")}
                  </span>
                </div>
              </div>
              <Badge
                variant={isModalEnabled ? "default" : "secondary"}
                className="text-[10px]"
              >
                {isModalEnabled ? "نشط" : "متوقف"}
              </Badge>
            </div>
          </div>

          {/* Segmented Navigation Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-muted/40 p-1 rounded-2xl border border-border/60 inline-flex flex-wrap h-auto gap-1">
              <TabsTrigger
                value="community"
                className="rounded-xl px-4 py-2 gap-2 text-xs sm:text-sm font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground border border-transparent data-[state=active]:border-border/80 transition-all"
              >
                <Users2 className="size-4" />
                <span>{t("tabs.community")}</span>
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                  {communityGroups.length}
                </Badge>
              </TabsTrigger>

              <TabsTrigger
                value="social"
                className="rounded-xl px-4 py-2 gap-2 text-xs sm:text-sm font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground border border-transparent data-[state=active]:border-border/80 transition-all"
              >
                <Share2 className="size-4" />
                <span>{t("tabs.social")}</span>
                {activeSocialCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                    {activeSocialCount}
                  </Badge>
                )}
              </TabsTrigger>

              <TabsTrigger
                value="onboarding"
                className="rounded-xl px-4 py-2 gap-2 text-xs sm:text-sm font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground border border-transparent data-[state=active]:border-border/80 transition-all"
              >
                <MessageSquareHeart className="size-4" />
                <span>{t("tabs.onboarding")}</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="community" className="m-0 focus-visible:outline-none">
              <CommunityGroupsTab groups={communityGroups} />
            </TabsContent>

            <TabsContent value="social" className="m-0 focus-visible:outline-none">
              <SocialLinksTab links={socialLinks} />
            </TabsContent>

            <TabsContent value="onboarding" className="m-0 focus-visible:outline-none">
              <OnboardingTab
                settings={settings}
                primaryGroup={primaryGroup}
                onOpenPreview={() => setPreviewModalOpen(true)}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Live Test Welcome Modal Dialog */}
      <CommunityWelcomeDialog
        open={previewModalOpen}
        onOpenChange={setPreviewModalOpen}
        primaryGroup={primaryGroup}
        secondaryGroups={communityGroups.filter((g) => g.id !== primaryGroup?.id)}
        socialLinks={socialLinks.filter((l) => l.isActive && l.url)}
        customTitle={customTitle}
        customDescription={customDesc}
        onContinue={() => setPreviewModalOpen(false)}
      />
    </div>
  );
}
