"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import QRCode from "qrcode";
import {
  Share2,
  Copy,
  Check,
  QrCode as QrIcon,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Download,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  buildWhatsAppShareUrl,
  buildWhatsAppText,
  buildTwitterShareUrl,
  buildFacebookShareUrl,
  buildFacebookPostText,
  buildInstagramCaption,
  buildTelegramShareUrl,
  buildLinkedInShareUrl,
  type ShareArticleData,
} from "../utils/share-generator";

export interface ArticleShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  article: {
    title: string;
    excerpt?: string | null;
    slug: string;
    authorName?: string;
    categoryName?: string;
  };
}

export function ArticleShareDialog({
  open,
  onOpenChange,
  article,
}: ArticleShareDialogProps) {
  const t = useTranslations("articles.detail.share");
  const locale = useLocale();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [showSnippet, setShowSnippet] = useState(false);

  // Dynamic current article URL
  const currentUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${locale === "en" ? "/en" : ""}/articles/${article.slug}`
      : `/articles/${article.slug}`;

  const shareData: ShareArticleData = {
    title: article.title,
    excerpt: article.excerpt,
    slug: article.slug,
    url: currentUrl,
    authorName: article.authorName,
    categoryName: article.categoryName,
    locale,
  };

  useEffect(() => {
    if (open && showQr && !qrDataUrl && currentUrl) {
      QRCode.toDataURL(currentUrl, {
        width: 220,
        margin: 1.5,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    }
  }, [open, showQr, qrDataUrl, currentUrl]);

  const handleCopy = async (text: string, key: string, toastMessage: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        toast.success(toastMessage);
        setTimeout(() => setCopiedKey(null), 2500);
      } catch {
        toast.error("Failed to copy");
      }
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt || article.title,
          url: currentUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopy(currentUrl, "link", t("copiedLinkToast"));
    }
  };

  const handleFacebookShare = async (e: React.MouseEvent) => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      try {
        const postText = buildFacebookPostText(shareData);
        await navigator.clipboard.writeText(postText);
        toast.success(t("copiedFacebookToast"));
      } catch {
        // Fallback
      }
    }
  };

  const hasNativeShare = typeof navigator !== "undefined" && Boolean(navigator.share);
  const customSnippetText = buildInstagramCaption(shareData);

  const apps = [
    {
      key: "whatsapp",
      name: t("whatsapp"),
      href: buildWhatsAppShareUrl(shareData),
      color: "bg-emerald-600 hover:bg-emerald-700 text-white",
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.836.814 2.791.814 3.18 0 5.766-2.587 5.766-5.766.002-3.18-2.584-5.766-5.766-5.766zm9.969 5.766c0 5.485-4.484 9.969-9.969 9.969-1.748 0-3.385-.453-4.814-1.246l-5.217 1.368 1.393-5.093c-.88-1.488-1.393-3.228-1.393-5.084 0-5.485 4.484-9.969 9.969-9.969 5.485 0 9.969 4.484 9.969 9.969z" />
        </svg>
      ),
    },
    {
      key: "facebook",
      name: t("facebook"),
      href: buildFacebookShareUrl(shareData),
      onClick: handleFacebookShare,
      color: "bg-blue-600 hover:bg-blue-700 text-white",
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M9 8H7v3h2v9h3v-9h3.6L16 8h-4V6.5c0-.8.7-1 1.3-1H16V2h-4.2C7.5 2 7 3.8 7 5.7V8z" />
        </svg>
      ),
    },
    {
      key: "instagram",
      name: t("instagram"),
      onClick: () => handleCopy(customSnippetText, "ig", t("copiedInstagramToast")),
      color: "bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 hover:opacity-95 text-white",
      icon: (
        <svg className="size-5 stroke-current fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      ),
    },
    {
      key: "x",
      name: t("x"),
      href: buildTwitterShareUrl(shareData),
      color: "bg-black dark:bg-zinc-800 hover:bg-zinc-800 text-white",
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M18.2 2.4h3.3L14.3 11l8.5 11.3h-6.7l-5.2-6.9-6 6.9H1.6l7.7-8.8L1.3 2.4H8l4.7 6.3 5.5-6.3zm-1.2 17.6h1.8L7.1 4.5H5.1l11.9 15.5z" />
        </svg>
      ),
    },
    {
      key: "telegram",
      name: t("telegram"),
      href: buildTelegramShareUrl(shareData),
      color: "bg-sky-500 hover:bg-sky-600 text-white",
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .37z" />
        </svg>
      ),
    },
    {
      key: "linkedin",
      name: t("linkedin"),
      href: buildLinkedInShareUrl(shareData),
      color: "bg-blue-700 hover:bg-blue-800 text-white",
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.27 1.64 1.64 0 0 0 0 3.27m1.4 9.74V9.93H5.06v8.57h2.8z" />
        </svg>
      ),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[94vw] max-w-[460px] p-4 sm:p-6 rounded-3xl border border-border/70 bg-card overflow-hidden">
        {/* Simple Clean Header */}
        <DialogHeader className="text-start pb-2">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Share2 className="size-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-base sm:text-lg font-bold font-heading text-foreground">
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground truncate">
                {article.title}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* Quick Apps Icons Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5">
            {apps.map((app) => {
              if (app.href) {
                return (
                  <a
                    key={app.key}
                    href={app.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={app.onClick}
                    className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-muted/40 transition-all text-center group cursor-pointer"
                  >
                    <div
                      className={cn(
                        "size-11 sm:size-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 border border-white/10",
                        app.color
                      )}
                    >
                      {app.icon}
                    </div>
                    <span className="text-[11px] font-semibold text-foreground/80 group-hover:text-foreground truncate max-w-full">
                      {app.name}
                    </span>
                  </a>
                );
              }

              return (
                <button
                  key={app.key}
                  type="button"
                  onClick={app.onClick}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-muted/40 transition-all text-center group cursor-pointer"
                >
                  <div
                    className={cn(
                      "size-11 sm:size-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 border border-white/10",
                      app.color
                    )}
                  >
                    {app.icon}
                  </div>
                  <span className="text-[11px] font-semibold text-foreground/80 group-hover:text-foreground truncate max-w-full">
                    {app.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Copy Direct Link Row */}
          <div className="flex items-center gap-2 p-1.5 rounded-xl border border-border/70 bg-muted/20">
            <span
              className="text-xs font-mono text-muted-foreground truncate px-2 flex-1 select-all"
              dir="ltr"
            >
              {currentUrl}
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleCopy(currentUrl, "link", t("copiedLinkToast"))}
              className="gap-1.5 rounded-lg text-xs font-bold shrink-0"
            >
              {copiedKey === "link" ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span>{t("copied")}</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>{t("copyLink")}</span>
                </>
              )}
            </Button>
          </div>

          {/* Extra Options: Native Share & Expandable Views */}
          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            {hasNativeShare ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleNativeShare}
                className="gap-1.5 rounded-xl text-xs font-semibold"
              >
                <Smartphone className="size-3.5 text-primary" />
                <span>{t("nativeShare")}</span>
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-1.5">
              {/* Toggle Custom Snippet */}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowSnippet(!showSnippet);
                  if (showQr) setShowQr(false);
                }}
                className="gap-1 text-xs text-muted-foreground hover:text-foreground rounded-xl"
              >
                <span>{showSnippet ? t("hideSnippet") : t("viewSnippet")}</span>
                {showSnippet ? (
                  <ChevronUp className="size-3" />
                ) : (
                  <ChevronDown className="size-3" />
                )}
              </Button>

              {/* Toggle QR Code */}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowQr(!showQr);
                  if (showSnippet) setShowSnippet(false);
                }}
                className="gap-1 text-xs text-muted-foreground hover:text-foreground rounded-xl"
              >
                <QrIcon className="size-3.5 text-primary" />
                <span>{showQr ? t("hideQr") : t("viewQr")}</span>
              </Button>
            </div>
          </div>

          {/* Expandable 1: Custom Formatted Caption & Hashtags */}
          {showSnippet && (
            <div className="p-3.5 rounded-2xl border border-border/70 bg-muted/20 space-y-2.5 animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-foreground">
                  {t("customCaptions")}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleCopy(customSnippetText, "snippet", t("copiedInstagramToast"))
                  }
                  className="h-7 text-xs gap-1 rounded-lg"
                >
                  {copiedKey === "snippet" ? (
                    <>
                      <Check className="size-3 text-emerald-500" />
                      <span>{t("copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" />
                      <span>{t("copyLink")}</span>
                    </>
                  )}
                </Button>
              </div>
              <div className="max-h-36 overflow-y-auto text-xs text-foreground/80 font-sans leading-relaxed whitespace-pre-wrap select-all p-2 rounded-xl bg-card border border-border/50">
                {customSnippetText}
              </div>
            </div>
          )}

          {/* Expandable 2: QR Code View */}
          {showQr && (
            <div className="p-4 rounded-2xl border border-border/70 bg-muted/20 flex flex-col items-center justify-center text-center space-y-2.5 animate-in fade-in-50 duration-200">
              {qrDataUrl ? (
                <div className="p-2.5 bg-white rounded-2xl border border-border/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="Article QR Code"
                    className="size-36 sm:size-40 object-contain"
                  />
                </div>
              ) : (
                <div className="size-36 flex items-center justify-center text-muted-foreground">
                  <QrIcon className="size-12 animate-pulse" />
                </div>
              )}
              <p className="text-[11px] text-muted-foreground max-w-xs">
                {t("scanQrHint")}
              </p>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`qr-${article.slug}.png`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                >
                  <Download className="size-3.5" />
                  <span>تحميل الرمز (Download)</span>
                </a>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
