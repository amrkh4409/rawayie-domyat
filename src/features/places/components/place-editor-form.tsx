"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  Check,
  Compass,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { PlaceLocationPicker } from "./place-location-picker";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { CreatePlaceBody, PlaceDetailView, PlaceMediaInput } from "@/types/api/place";
import type { PlaceStatus } from "@/types/api/enums";

interface PlaceEditorFormProps {
  initialPlace?: PlaceDetailView | null;
  categories: PlaceCategoryView[];
  onSubmit: (data: CreatePlaceBody) => Promise<void>;
  className?: string;
}

const DAYS = [
  "saturday",
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
] as const;

export function PlaceEditorForm({
  initialPlace,
  categories,
  onSubmit,
  className,
}: PlaceEditorFormProps) {
  const t = useTranslations("studio.places");
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");

  // Form State
  const [status, setStatus] = useState<PlaceStatus>(
    initialPlace?.status || "PUBLISHED",
  );
  const [categoryId, setCategoryId] = useState(
    initialPlace?.category?.id || categories[0]?.id || "",
  );
  const [latitude, setLatitude] = useState(initialPlace?.latitude || 31.4165);
  const [longitude, setLongitude] = useState(initialPlace?.longitude || 31.8133);
  const [isFeatured, setIsFeatured] = useState(initialPlace?.isFeatured || false);
  const [isVerified, setIsVerified] = useState(initialPlace?.isVerified || false);

  // Contact Info
  const [phone, setPhone] = useState(initialPlace?.phone || "");
  const [email, setEmail] = useState(initialPlace?.email || "");
  const [website, setWebsite] = useState(initialPlace?.website || "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    initialPlace?.googleMapsUrl || "",
  );
  const [facebook, setFacebook] = useState(initialPlace?.facebook || "");
  const [instagram, setInstagram] = useState(initialPlace?.instagram || "");

  // Arabic Content
  const [arName, setArName] = useState(initialPlace?.name || "");
  const [arShortDesc, setArShortDesc] = useState(
    initialPlace?.shortDescription || "",
  );
  const [arDesc, setArDesc] = useState(initialPlace?.description || "");
  const [arAddress, setArAddress] = useState(initialPlace?.address || "");

  // English Content
  const [enName, setEnName] = useState("");
  const [enShortDesc, setEnShortDesc] = useState("");
  const [enDesc, setEnDesc] = useState("");
  const [enAddress, setEnAddress] = useState("");

  // Opening Hours
  const [openingHours, setOpeningHours] = useState<Record<string, any>>(
    initialPlace?.openingHours || {
      saturday: { open: "09:00", close: "22:00", closed: false },
      sunday: { open: "09:00", close: "22:00", closed: false },
      monday: { open: "09:00", close: "22:00", closed: false },
      tuesday: { open: "09:00", close: "22:00", closed: false },
      wednesday: { open: "09:00", close: "22:00", closed: false },
      thursday: { open: "09:00", close: "22:00", closed: false },
      friday: { open: "00:00", close: "23:59", closed: false },
    },
  );

  // Media Gallery
  const [mediaList, setMediaList] = useState<PlaceMediaInput[]>(
    initialPlace?.media?.map((m) => ({
      type: m.type,
      provider: m.provider,
      url: m.url,
      title: m.title || undefined,
      caption: m.caption || undefined,
    })) || [],
  );

  const [newMediaUrl, setNewMediaUrl] = useState("");
  const [newMediaType, setNewMediaType] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [newMediaTitle, setNewMediaTitle] = useState("");

  const handleAddMedia = () => {
    if (!newMediaUrl.trim()) return;
    const isYt = newMediaUrl.includes("youtube.com") || newMediaUrl.includes("youtu.be");

    setMediaList((prev) => [
      ...prev,
      {
        type: newMediaType,
        provider: isYt ? "YOUTUBE" : "EXTERNAL",
        url: newMediaUrl.trim(),
        title: newMediaTitle.trim() || undefined,
        sortOrder: prev.length + 1,
      },
    ]);
    setNewMediaUrl("");
    setNewMediaTitle("");
  };

  const handleRemoveMedia = (index: number) => {
    setMediaList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!arName.trim()) {
      toast.error(t("arabicName"));
      return;
    }

    if (!categoryId) {
      toast.error(t("category"));
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreatePlaceBody = {
        status,
        categoryId,
        latitude,
        longitude,
        isFeatured,
        isVerified,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        website: website.trim() || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        facebook: facebook.trim() || undefined,
        instagram: instagram.trim() || undefined,
        openingHours,
        translations: [
          {
            locale: "AR",
            name: arName.trim(),
            shortDescription: arShortDesc.trim() || undefined,
            description: arDesc.trim() || undefined,
            address: arAddress.trim() || undefined,
          },
          ...(enName.trim()
            ? [
                {
                  locale: "EN" as const,
                  name: enName.trim(),
                  shortDescription: enShortDesc.trim() || undefined,
                  description: enDesc.trim() || undefined,
                  address: enAddress.trim() || undefined,
                },
              ]
            : []),
        ],
        media: mediaList.length > 0 ? mediaList : undefined,
      };

      await onSubmit(payload);
      toast.success(t("saveSuccess"));
      router.push("/studio/places");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save place");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-8", className)}>
      {/* 1. Basic Metadata */}
      <FadeInUp>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <h3 className="font-bold font-heading text-base text-foreground border-b border-border/50 pb-3">
            {t("basicInfo")}
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Category Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("category")}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("status")}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PlaceStatus)}
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                <option value="PUBLISHED">{t("statusPublished")}</option>
                <option value="DRAFT">{t("statusDraft")}</option>
                <option value="ARCHIVED">{t("statusArchived")}</option>
              </select>
            </div>
          </div>

          {/* Map Visibility & Importance Section */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/20 p-4 mt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-2">
                <Compass className="size-4 text-primary" />
                {t("mapVisibility")}
              </span>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="size-3.5 rounded-sm border-border text-primary focus:ring-primary/20"
                />
                <span>{t("verified")}</span>
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {t("importance")}
              </span>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <button
                  type="button"
                  onClick={() => setIsFeatured(true)}
                  className={cn(
                    "flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all border",
                    isFeatured
                      ? "border-primary/50 bg-primary/15 text-primary shadow-none"
                      : "border-border bg-card/60 text-muted-foreground hover:text-foreground hover:bg-card",
                  )}
                >
                  <span className={cn("size-2 rounded-full", isFeatured ? "bg-primary animate-pulse" : "bg-muted-foreground/40")} />
                  {t("importanceImportant")}
                </button>

                <button
                  type="button"
                  onClick={() => setIsFeatured(false)}
                  className={cn(
                    "flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all border",
                    !isFeatured
                      ? "border-primary/50 bg-primary/15 text-primary shadow-none"
                      : "border-border bg-card/60 text-muted-foreground hover:text-foreground hover:bg-card",
                  )}
                >
                  <span className={cn("size-2 rounded-full", !isFeatured ? "bg-primary" : "bg-muted-foreground/40")} />
                  {t("importanceNormal")}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground/80">
                {t("mapVisibilityHint")}
              </p>
            </div>
          </div>
        </section>
      </FadeInUp>

      {/* 2. Bilingual Content Tabs */}
      <FadeInUp delay={0.05}>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-3">
            <h3 className="font-bold font-heading text-base text-foreground">
              {t("basicInfo")}
            </h3>
            <div className="flex rounded-xl bg-muted p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab("ar")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer",
                  activeTab === "ar"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground",
                )}
              >
                العربية (AR)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("en")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer",
                  activeTab === "en"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground",
                )}
              >
                English (EN)
              </button>
            </div>
          </div>

          {activeTab === "ar" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("arabicName")} *
                </label>
                <input
                  type="text"
                  required
                  value={arName}
                  onChange={(e) => setArName(e.target.value)}
                  placeholder="مثال: جامع البحر، فنار رأس البر"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("arabicShortDesc")}
                </label>
                <input
                  type="text"
                  value={arShortDesc}
                  onChange={(e) => setArShortDesc(e.target.value)}
                  placeholder="وصف مختصر للمكان يظهر في البطاقات"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("arabicDesc")}
                </label>
                <textarea
                  rows={4}
                  value={arDesc}
                  onChange={(e) => setArDesc(e.target.value)}
                  placeholder="تفاصيل تاريخية، مواصفات، ومعلومات إضافية..."
                  className="w-full rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("arabicAddress")}
                </label>
                <input
                  type="text"
                  value={arAddress}
                  onChange={(e) => setArAddress(e.target.value)}
                  placeholder="مثال: شارع النيل، رأس البر"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("englishName")}
                </label>
                <input
                  type="text"
                  value={enName}
                  onChange={(e) => setEnName(e.target.value)}
                  placeholder="e.g. Al-Bahr Mosque, Ras El Bar Lighthouse"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("englishShortDesc")}
                </label>
                <input
                  type="text"
                  value={enShortDesc}
                  onChange={(e) => setEnShortDesc(e.target.value)}
                  placeholder="Short description for preview cards"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("englishDesc")}
                </label>
                <textarea
                  rows={4}
                  value={enDesc}
                  onChange={(e) => setEnDesc(e.target.value)}
                  placeholder="Detailed description, historical notes, visitor guide..."
                  className="w-full rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground">
                  {t("englishAddress")}
                </label>
                <input
                  type="text"
                  value={enAddress}
                  onChange={(e) => setEnAddress(e.target.value)}
                  placeholder="e.g. Corniche El Nil, Ras El Bar"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>
            </div>
          )}
        </section>
      </FadeInUp>

      {/* 3. Location Picker with Map & Presets */}
      <FadeInUp delay={0.1}>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <h3 className="font-bold font-heading text-base text-foreground border-b border-border/50 pb-3">
            {t("coordinates")}
          </h3>

          <PlaceLocationPicker
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("latitude")}</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-mono text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("longitude")}</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-mono text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
          </div>
        </section>
      </FadeInUp>

      {/* 4. Contact & Directions */}
      <FadeInUp delay={0.15}>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <h3 className="font-bold font-heading text-base text-foreground border-b border-border/50 pb-3">
            {t("contactInfo")}
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("phone")}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="057xxxxxxx"
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("email")}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="info@example.com"
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("website")}</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("googleMapsUrl")}</label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("facebook")}</label>
              <input
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("instagram")}</label>
              <input
                type="url"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
                dir="ltr"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
          </div>
        </section>
      </FadeInUp>

      {/* 5. Weekly Opening Hours */}
      <FadeInUp delay={0.2}>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <h3 className="font-bold font-heading text-base text-foreground border-b border-border/50 pb-3">
            {t("openingHours")}
          </h3>

          <div className="flex flex-col gap-2.5">
            {DAYS.map((day) => {
              const sched = openingHours[day] || { open: "09:00", close: "22:00", closed: false };
              return (
                <div
                  key={day}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-muted/20 p-3"
                >
                  <span className="w-24 text-xs font-bold text-foreground capitalize">
                    {day}
                  </span>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sched.closed || false}
                        onChange={(e) => {
                          setOpeningHours((prev) => ({
                            ...prev,
                            [day]: { ...sched, closed: e.target.checked },
                          }));
                        }}
                        className="size-3.5 rounded-sm border-border text-destructive focus:ring-destructive/20"
                      />
                      <span>{t("closed")}</span>
                    </label>

                    {!sched.closed && (
                      <div className="flex items-center gap-2 text-xs">
                        <input
                          type="time"
                          value={sched.open || "09:00"}
                          onChange={(e) => {
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...sched, open: e.target.value },
                            }));
                          }}
                          className="h-8 rounded-lg border border-border/80 bg-background px-2 font-mono text-xs text-foreground"
                        />
                        <span className="text-muted-foreground">-</span>
                        <input
                          type="time"
                          value={sched.close || "22:00"}
                          onChange={(e) => {
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...sched, close: e.target.value },
                            }));
                          }}
                          className="h-8 rounded-lg border border-border/80 bg-background px-2 font-mono text-xs text-foreground"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </FadeInUp>

      {/* 6. Media Gallery Items */}
      <FadeInUp delay={0.25}>
        <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
          <h3 className="font-bold font-heading text-base text-foreground border-b border-border/50 pb-3">
            {t("media")}
          </h3>

          {/* Add Media Item Box */}
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border/60 bg-muted/20 p-4">
            <div className="flex-1 min-w-[200px] flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("mediaUrl")}</label>
              <input
                type="url"
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                placeholder="https://... (Image or YouTube link)"
                className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground"
              />
            </div>

            <div className="w-32 flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("mediaType")}</label>
              <select
                value={newMediaType}
                onChange={(e) => setNewMediaType(e.target.value as any)}
                className="h-9 rounded-xl border border-border/80 bg-background px-2 text-xs text-foreground"
              >
                <option value="IMAGE">{t("image")}</option>
                <option value="VIDEO">{t("video")}</option>
              </select>
            </div>

            <div className="flex-1 min-w-[160px] flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">{t("mediaTitle")}</label>
              <input
                type="text"
                value={newMediaTitle}
                onChange={(e) => setNewMediaTitle(e.target.value)}
                placeholder="Optional title"
                className="h-9 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground"
              />
            </div>

            <button
              type="button"
              onClick={handleAddMedia}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>{t("addMedia")}</span>
            </button>
          </div>

          {/* Media Items List */}
          {mediaList.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {mediaList.map((m, i) => (
                <div
                  key={i}
                  className="relative aspect-video rounded-2xl border border-border/70 bg-muted/40 p-2 flex flex-col justify-between overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-foreground">
                    <span className="flex items-center gap-1">
                      {m.type === "VIDEO" ? (
                        <Video className="size-3 text-primary" />
                      ) : (
                        <Camera className="size-3 text-primary" />
                      )}
                      <span>{m.type}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(i)}
                      className="rounded-full bg-destructive/10 p-1 text-destructive hover:bg-destructive/20 cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                  <span className="line-clamp-2 text-[10px] text-muted-foreground truncate" dir="ltr">
                    {m.url}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </FadeInUp>

      {/* Submit Button Bar */}
      <FadeInUp delay={0.3}>
        <div className="flex items-center justify-end gap-3 border-t border-border/60 pt-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-3 text-sm font-bold text-primary-foreground shadow-lg hover:bg-primary/90 transition-all hover:scale-102 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{t("saving")}</span>
              </>
            ) : (
              <>
                <Check className="size-4" />
                <span>{t("save")}</span>
              </>
            )}
          </button>
        </div>
      </FadeInUp>
    </form>
  );
}
