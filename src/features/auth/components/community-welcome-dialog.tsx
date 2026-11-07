"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, ExternalLink, Sparkles, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { CommunityGroup, SocialLink } from "@/types/api/settings";
import { PlatformIcon } from "@/features/settings/components/platform-icons";

interface CommunityWelcomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  primaryGroup?: CommunityGroup | null;
  secondaryGroups?: CommunityGroup[];
  socialLinks?: SocialLink[];
  customTitle?: string;
  customDescription?: string;
  onContinue: () => void;
}

export function CommunityWelcomeDialog({
  open,
  onOpenChange,
  primaryGroup,
  secondaryGroups = [],
  socialLinks = [],
  customTitle,
  customDescription,
  onContinue,
}: CommunityWelcomeDialogProps) {
  const t = useTranslations("auth.communityModal");
  const locale = useLocale();

  const handleContinue = () => {
    onOpenChange(false);
    onContinue();
  };

  const title = customTitle || t("title");
  const description = customDescription || t("description");

  return (
    <Dialog open={open} onOpenChange={(v) => {
      onOpenChange(v);
      if (!v) onContinue();
    }}>
      <DialogContent className="sm:max-w-[540px] p-0 overflow-hidden border-border/80 bg-gradient-to-b from-card via-card to-background">
        {/* Decorative Top Accent Banner */}
        <div className="relative h-28 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-6 flex items-center justify-between overflow-hidden border-b border-border/50">
          <div className="absolute -top-12 -start-12 size-40 rounded-full bg-primary/20 blur-2xl pointer-events-none" />
          <div className="absolute top-1/2 end-6 -translate-y-1/2 size-24 rounded-full bg-blue-500/10 blur-xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3.5">
            <div className="size-14 rounded-2xl bg-gradient-to-tr from-primary to-primary/80 text-primary-foreground flex items-center justify-center border border-primary/30 shrink-0 ring-4 ring-background">
              <Sparkles className="size-7 animate-pulse" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold tracking-wider uppercase text-primary inline-flex items-center gap-1">
                <CheckCircle2 className="size-3" />
                <span>{t("accountCreated")}</span>
              </span>
              <h2 className="text-xl font-black font-heading tracking-tight text-foreground">
                {title}
              </h2>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>

          {/* Primary Featured Group (e.g. Facebook Group) */}
          {primaryGroup && (
            <div className="relative rounded-2xl border-2 border-primary/30 bg-primary/[0.03] p-5 space-y-4 hover:border-primary/50 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <PlatformIcon platform={primaryGroup.platform} className="size-6 fill-current" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-foreground">
                        {primaryGroup.name}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {primaryGroup.description || t("primaryGroupDefaultDesc")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Join CTA Button */}
              <a
                href={primaryGroup.url}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3 px-4 border border-blue-700/50 transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                <PlatformIcon platform={primaryGroup.platform} className="size-4 fill-current" />
                <span>{t("joinNow")}</span>
                <ExternalLink className="size-3.5 opacity-80" />
              </a>
            </div>
          )}

          {/* Secondary Community Groups (WhatsApp, Telegram, etc.) */}
          {secondaryGroups.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                {t("otherCommunities")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {secondaryGroups.map((group) => (
                  <a
                    key={group.id}
                    href={group.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-xl border border-border/70 hover:border-primary/40 bg-card hover:bg-primary/[0.02] flex items-center justify-between gap-2 transition-all group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="size-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                        <PlatformIcon platform={group.platform} className="size-4" />
                      </div>
                      <span className="text-xs font-bold text-foreground truncate">
                        {group.name}
                      </span>
                    </div>
                    <ExternalLink className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Social Profiles Row */}
          {socialLinks.length > 0 && (
            <div className="pt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{t("followUs")}</span>
              <div className="flex items-center gap-1.5">
                {socialLinks.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={link.platform}
                    className="size-8 rounded-lg border border-border/60 bg-muted/30 hover:bg-primary/10 hover:text-primary hover:border-primary/40 flex items-center justify-center transition-colors"
                  >
                    <PlatformIcon platform={link.platform} className="size-3.5" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Dialog Footer Action: Continue to site */}
          <div className="pt-3 border-t border-border/60 flex items-center justify-end gap-3">
            <Button
              onClick={handleContinue}
              className="w-full sm:w-auto gap-2 rounded-xl font-bold"
            >
              <span>{t("continueToSite")}</span>
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

