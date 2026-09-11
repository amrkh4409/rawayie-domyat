"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import gsap from "gsap";
import { Check, Cookie, Settings, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export const COOKIE_STORAGE_KEY = "rawaya_cookie_consent";

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  preferences: boolean;
  timestamp: string;
}

function subscribeToStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getConsentSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(COOKIE_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function CookieConsent() {
  const t = useTranslations("cookieConsent");
  const bannerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const consentSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getConsentSnapshot,
    () => ""
  );

  const [hasDismissed, setHasDismissed] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Granular choices inside the modal
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [preferencesEnabled, setPreferencesEnabled] = useState(true);

  const isVisible = isClient && !consentSnapshot && !hasDismissed;

  useEffect(() => {
    // Global listener to re-open cookie preferences from footer or privacy page
    const handleOpenSettings = () => {
      setIsDialogOpen(true);
    };

    window.addEventListener("open-cookie-settings", handleOpenSettings);
    return () => {
      window.removeEventListener("open-cookie-settings", handleOpenSettings);
    };
  }, []);

  // GSAP Entrance animation for banner
  useEffect(() => {
    if (!isVisible || !bannerRef.current) return;

    if (prefersReducedMotion) {
      gsap.set(bannerRef.current, { opacity: 1, y: 0 });
      return;
    }

    gsap.fromTo(
      bannerRef.current,
      { opacity: 0, y: 60, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.6,
        delay: 0.5,
        ease: "power3.out",
      }
    );
  }, [isVisible, prefersReducedMotion]);

  const saveConsent = (analytics: boolean, preferences: boolean) => {
    const consentData: CookieConsentState = {
      essential: true,
      analytics,
      preferences,
      timestamp: new Date().toISOString(),
    };

    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(consentData));
    } catch {
      // ignore storage errors
    }

    // Update Google Analytics consent mode dynamically
    if (
      typeof window !== "undefined" &&
      typeof (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag === "function"
    ) {
      (window as unknown as { gtag: (...args: unknown[]) => void }).gtag(
        "consent",
        "update",
        {
          analytics_storage: analytics ? "granted" : "denied",
        }
      );
    }

    // Animate banner exit with GSAP
    if (bannerRef.current && !prefersReducedMotion) {
      gsap.to(bannerRef.current, {
        opacity: 0,
        y: 40,
        scale: 0.96,
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
          setHasDismissed(true);
          setIsDialogOpen(false);
        },
      });
    } else {
      setHasDismissed(true);
      setIsDialogOpen(false);
    }
  };

  const handleAcceptAll = () => {
    setAnalyticsEnabled(true);
    setPreferencesEnabled(true);
    saveConsent(true, true);
  };

  const handleRejectOptional = () => {
    setAnalyticsEnabled(false);
    setPreferencesEnabled(false);
    saveConsent(false, false);
  };

  const handleSavePreferences = () => {
    saveConsent(analyticsEnabled, preferencesEnabled);
  };

  if (!isClient) return null;

  return (
    <>
      {/* Floating Cookie Consent Banner */}
      {isVisible && (
        <aside
          ref={bannerRef}
          aria-label={t("title")}
          className="fixed bottom-4 sm:bottom-6 start-4 sm:start-6 end-4 sm:end-auto z-50 max-w-lg w-auto opacity-0"
        >
          <div className="relative rounded-2xl border border-border/80 bg-card/95 p-5 sm:p-6 shadow-2xl backdrop-blur-md overflow-hidden text-foreground">
            {/* Ambient Coastal Accent Glow */}
            <div className="absolute top-0 start-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-primary/40" />
            <div className="absolute -top-10 -end-10 size-32 rounded-full bg-primary/10 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col gap-4">
              {/* Header: Icon, Title & Close */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Cookie className="size-4" />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold font-heading text-foreground">
                    {t("title")}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleRejectOptional}
                  aria-label={t("rejectOptional")}
                  className="size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Description & Links */}
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t("description")}{" "}
                <Link
                  href="/privacy"
                  className="text-primary hover:underline font-medium inline-block"
                >
                  {t("privacyLink")}
                </Link>{" "}
                •{" "}
                <Link
                  href="/terms"
                  className="text-primary hover:underline font-medium inline-block"
                >
                  {t("termsLink")}
                </Link>
                .
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={handleAcceptAll}
                  className="rounded-xl px-4 text-xs font-bold shadow-xs shadow-primary/20 hover:shadow-primary/30 transition-all cursor-pointer"
                >
                  <Check className="size-3.5 me-1.5" />
                  <span>{t("acceptAll")}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRejectOptional}
                  className="rounded-xl px-3.5 text-xs font-semibold border-border/80 hover:bg-muted/70 transition-all cursor-pointer"
                >
                  <span>{t("rejectOptional")}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDialogOpen(true)}
                  className="rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                >
                  <Settings className="size-3.5 me-1.5 text-primary" />
                  <span>{t("customize")}</span>
                </Button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Detailed Cookie Preferences Modal */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md sm:max-w-lg rounded-2xl p-6 border-border/80 bg-card">
          <DialogHeader className="gap-2">
            <div className="flex items-center gap-2.5 text-primary">
              <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <ShieldCheck className="size-4" />
              </div>
              <DialogTitle className="text-base sm:text-lg font-bold font-heading text-foreground">
                {t("dialog.title")}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t("dialog.description")}
            </DialogDescription>
          </DialogHeader>

          {/* Granular Categories */}
          <div className="space-y-4 py-3">
            {/* Category 1: Essential (Always Active) */}
            <div className="rounded-xl border border-border/70 bg-muted/30 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs sm:text-sm font-bold text-foreground">
                  {t("dialog.essential.title")}
                </span>
                <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-secondary-foreground dark:text-secondary">
                  {t("dialog.alwaysActive")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("dialog.essential.description")}
              </p>
            </div>

            {/* Category 2: Analytics */}
            <div className="rounded-xl border border-border/70 bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="cookie-analytics-toggle"
                  className="text-xs sm:text-sm font-bold text-foreground cursor-pointer"
                >
                  {t("dialog.analytics.title")}
                </label>
                <Switch
                  id="cookie-analytics-toggle"
                  checked={analyticsEnabled}
                  onCheckedChange={setAnalyticsEnabled}
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("dialog.analytics.description")}
              </p>
            </div>

            {/* Category 3: Preferences */}
            <div className="rounded-xl border border-border/70 bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="cookie-preferences-toggle"
                  className="text-xs sm:text-sm font-bold text-foreground cursor-pointer"
                >
                  {t("dialog.preferences.title")}
                </label>
                <Switch
                  id="cookie-preferences-toggle"
                  checked={preferencesEnabled}
                  onCheckedChange={setPreferencesEnabled}
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("dialog.preferences.description")}
              </p>
            </div>
          </div>

          <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRejectOptional}
              className="rounded-xl text-xs"
            >
              {t("rejectOptional")}
            </Button>
            <Button
              size="sm"
              onClick={handleSavePreferences}
              className="rounded-xl text-xs font-bold"
            >
              {t("dialog.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
