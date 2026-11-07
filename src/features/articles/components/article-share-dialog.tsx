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
  ExternalLink,
  MessageCircle,
  Download,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const [activeCaptionTab, setActiveCaptionTab] = useState<"whatsapp" | "instagram" | "facebook">("whatsapp");

  // Determine the canonical public URL for this article
  const currentUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${locale === "en" ? "/en" : ""}/articles/${article.slug}`
      : `https://rawayie-domyat.com${locale === "en" ? "/en" : ""}/articles/${article.slug}`;

  const shareData: ShareArticleData = {
    title: article.title,
    excerpt: article.excerpt,
    slug: article.slug,
    url: currentUrl,
    authorName: article.authorName,
    categoryName: article.categoryName,
    locale,
  };

  // Generate offline QR Code whenever dialog opens
  useEffect(() => {
    if (open && currentUrl) {
      QRCode.toDataURL(currentUrl, {
        width: 256,
        margin: 1.5,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    }
  }, [open, currentUrl]);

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
        // User cancelled or share failed silently
      }
    } else {
      handleCopy(currentUrl, "link", t("copiedLinkToast"));
    }
  };

  const handleFacebookShare = async () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(facebookText);
        toast.success(t("copiedFacebookToast"));
      } catch {
        // Fallback
      }
    }
  };

  const hasNativeShare = typeof navigator !== "undefined" && Boolean(navigator.share);

  const whatsappText = buildWhatsAppText(shareData);
  const instagramCaption = buildInstagramCaption(shareData);
  const facebookText = buildFacebookPostText(shareData);

  const apps = [
    {
      key: "whatsapp",
      name: t("whatsapp"),
      href: buildWhatsAppShareUrl(shareData),
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.836.814 2.791.814 3.18 0 5.766-2.587 5.766-5.766.002-3.18-2.584-5.766-5.766-5.766zm9.969 5.766c0 5.485-4.484 9.969-9.969 9.969-1.748 0-3.385-.453-4.814-1.246l-5.217 1.368 1.393-5.093c-.88-1.488-1.393-3.228-1.393-5.084 0-5.485 4.484-9.969 9.969-9.969 5.485 0 9.969 4.484 9.969 9.969z" />
        </svg>
      ),
      bgClass: "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600/40",
    },
    {
      key: "facebook",
      name: t("facebook"),
      href: buildFacebookShareUrl(shareData),
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M9 8H7v3h2v9h3v-9h3.6L16 8h-4V6.5c0-.8.7-1 1.3-1H16V2h-4.2C7.5 2 7 3.8 7 5.7V8z" />
        </svg>
      ),
      bgClass: "bg-blue-600 hover:bg-blue-700 text-white border-blue-600/40",
    },
    {
      key: "x",
      name: t("x"),
      href: buildTwitterShareUrl(shareData),
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M18.2 2.4h3.3L14.3 11l8.5 11.3h-6.7l-5.2-6.9-6 6.9H1.6l7.7-8.8L1.3 2.4H8l4.7 6.3 5.5-6.3zm-1.2 17.6h1.8L7.1 4.5H5.1l11.9 15.5z" />
        </svg>
      ),
      bgClass: "bg-black dark:bg-zinc-900 hover:bg-zinc-800 text-white border-zinc-700/60",
    },
    {
      key: "telegram",
      name: t("telegram"),
      href: buildTelegramShareUrl(shareData),
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .37z" />
        </svg>
      ),
      bgClass: "bg-sky-500 hover:bg-sky-600 text-white border-sky-500/40",
    },
    {
      key: "linkedin",
      name: t("linkedin"),
      href: buildLinkedInShareUrl(shareData),
      icon: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.27 1.64 1.64 0 0 0 0 3.27m1.4 9.74V9.93H5.06v8.57h2.8z" />
        </svg>
      ),
      bgClass: "bg-blue-700 hover:bg-blue-800 text-white border-blue-700/40",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] p-0 overflow-hidden border border-border/80 bg-card">
        {/* Header */}
        <DialogHeader className="p-5 pb-3 border-b border-border/50 text-start">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Share2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold font-heading text-foreground">
                {t("dialogTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {article.title}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Content Tabs */}
        <div className="p-5 pt-3">
          <Tabs defaultValue="apps" className="space-y-4">
            <TabsList className="grid grid-cols-3 w-full rounded-xl bg-muted/50 p-1 border border-border/50">
              <TabsTrigger value="apps" className="rounded-lg text-xs font-bold gap-1.5 data-[state=active]:bg-background data-[state=active]:border data-[state=active]:border-border/60">
                <Share2 className="size-3.5" />
                <span>{t("quickApps")}</span>
              </TabsTrigger>
              <TabsTrigger value="captions" className="rounded-lg text-xs font-bold gap-1.5 data-[state=active]:bg-background data-[state=active]:border data-[state=active]:border-border/60">
                <Copy className="size-3.5" />
                <span>{t("customCaptions")}</span>
              </TabsTrigger>
              <TabsTrigger value="qr" className="rounded-lg text-xs font-bold gap-1.5 data-[state=active]:bg-background data-[state=active]:border data-[state=active]:border-border/60">
                <QrIcon className="size-3.5" />
                <span>{t("qrCode")}</span>
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: QUICK DIRECT APPS */}
            <TabsContent value="apps" className="space-y-4 focus-visible:outline-none">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {apps.map((app) => (
                  <a
                    key={app.key}
                    href={app.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={app.key === "facebook" ? handleFacebookShare : undefined}
                    className={cn(
                      "flex items-center gap-2.5 p-3 rounded-xl border text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98]",
                      app.bgClass
                    )}
                  >
                    {app.icon}
                    <span>{app.name}</span>
                  </a>
                ))}

                {/* Instagram Quick Copy Button */}
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(instagramCaption, "ig", t("copiedInstagramToast"))
                  }
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-pink-600/40 bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 hover:opacity-95 text-white text-xs font-bold transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <svg className="size-5 stroke-current fill-none shrink-0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>{t("instagram")}</span>
                </button>
              </div>

              {/* Native Device Share / Copy Direct Link Bar */}
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-border/50">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:flex-1 justify-start gap-2 text-xs font-mono truncate rounded-xl border-border/70"
                  onClick={() => handleCopy(currentUrl, "link", t("copiedLinkToast"))}
                >
                  {copiedKey === "link" ? (
                    <Check className="size-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="size-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="truncate" dir="ltr">{currentUrl}</span>
                </Button>

                {hasNativeShare && (
                  <Button
                    type="button"
                    onClick={handleNativeShare}
                    className="w-full sm:w-auto gap-2 rounded-xl text-xs font-bold shrink-0"
                  >
                    <Smartphone className="size-4" />
                    <span>{t("nativeShare")}</span>
                  </Button>
                )}
              </div>
            </TabsContent>

            {/* TAB 2: CUSTOM CAPTIONS & SNIPPETS */}
            <TabsContent value="captions" className="space-y-3.5 focus-visible:outline-none">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/50 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveCaptionTab("whatsapp")}
                  className={cn(
                    "flex-1 py-1.5 px-2 rounded-lg transition-colors cursor-pointer text-center",
                    activeCaptionTab === "whatsapp"
                      ? "bg-background text-foreground border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t("whatsapp")}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCaptionTab("instagram")}
                  className={cn(
                    "flex-1 py-1.5 px-2 rounded-lg transition-colors cursor-pointer text-center",
                    activeCaptionTab === "instagram"
                      ? "bg-background text-foreground border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t("instagram")}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCaptionTab("facebook")}
                  className={cn(
                    "flex-1 py-1.5 px-2 rounded-lg transition-colors cursor-pointer text-center",
                    activeCaptionTab === "facebook"
                      ? "bg-background text-foreground border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t("facebook")}
                </button>
              </div>

              {/* Preview Snippet Box */}
              <div className="relative rounded-xl border border-border/70 bg-muted/20 p-3.5 text-xs text-foreground/90 max-h-52 overflow-y-auto font-sans leading-relaxed whitespace-pre-wrap select-all">
                {activeCaptionTab === "whatsapp" && whatsappText}
                {activeCaptionTab === "instagram" && instagramCaption}
                {activeCaptionTab === "facebook" && facebookText}
              </div>

              {/* Copy Action Button */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-muted-foreground">
                  {activeCaptionTab === "instagram"
                    ? t("copiedInstagramToast")
                    : t("preview")}
                </span>

                <Button
                  type="button"
                  onClick={() => {
                    if (activeCaptionTab === "whatsapp") {
                      handleCopy(whatsappText, "wa", t("copiedWhatsAppToast"));
                    } else if (activeCaptionTab === "instagram") {
                      handleCopy(instagramCaption, "ig", t("copiedInstagramToast"));
                    } else {
                      handleCopy(facebookText, "fb", t("copiedFacebookToast"));
                    }
                  }}
                  className="gap-2 rounded-xl text-xs font-bold shrink-0"
                >
                  {copiedKey ? (
                    <>
                      <Check className="size-4 text-emerald-400" />
                      <span>{t("copySuccess")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      <span>
                        {activeCaptionTab === "whatsapp"
                          ? t("copyWhatsApp")
                          : activeCaptionTab === "instagram"
                          ? t("copyInstagram")
                          : t("copyFacebook")}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>

            {/* TAB 3: QR CODE */}
            <TabsContent value="qr" className="space-y-4 focus-visible:outline-none">
              <div className="flex flex-col items-center justify-center p-6 rounded-2xl border border-border/70 bg-muted/20 text-center space-y-3">
                {qrDataUrl ? (
                  <div className="p-3 bg-white rounded-2xl border border-border/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="Article QR Code"
                      className="size-48 object-contain"
                    />
                  </div>
                ) : (
                  <div className="size-48 flex items-center justify-center text-muted-foreground">
                    <QrIcon className="size-16 animate-pulse" />
                  </div>
                )}

                <div className="space-y-1 max-w-sm">
                  <p className="text-xs font-bold text-foreground">
                    {t("qrCode")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {t("scanQrHint")}
                  </p>
                </div>

                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`qr-${article.slug}.png`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline pt-1"
                  >
                    <Download className="size-3.5" />
                    <span>تحميل صورة الرمز (Download)</span>
                  </a>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}

