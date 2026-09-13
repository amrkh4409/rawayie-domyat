"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  Check,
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
      toast.error(t("arabicName") + " مطلوب");
      return;
    }

    if (!categoryId) {
      toast.error(t("category") + " مطلوب");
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
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <h3 className="font-bold text-base text-foreground border-b border-border/50 pb-3">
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
              <option value="PUBLISHED">منشور (Published)</option>
              <option value="DRAFT">مسودة (Draft)</option>
              <option value="ARCHIVED">مؤرشف (Archived)</option>
            </select>
          </div>
        </div>

        {/* Featured & Verified Toggles */}
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-foreground">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="size-4 rounded-sm border-border text-primary focus:ring-primary/20"
            />
            <span>{t("featured")}</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-foreground">
            <input
              type="checkbox"
              checked={isVerified}
              onChange={(e) => setIsVerified(e.target.checked)}
              className="size-4 rounded-sm border-border text-primary focus:ring-primary/20"
            />
            <span>{t("verified")}</span>
          </label>
        </div>
      </section>

      {/* 2. Bilingual Content Tabs */}
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <h3 className="font-bold text-base text-foreground">محتوى المكان</h3>
          <div className="flex rounded-xl bg-muted p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("ar")}
              className={cn(
                "px-3 py-1.5 rounded-lg transition-colors cursor-pointer",
                activeTab === "ar" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
              )}
            >
              العربية (AR)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("en")}
              className={cn(
                "px-3 py-1.5 rounded-lg transition-colors cursor-pointer",
                activeTab === "en" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground",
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
                placeholder="مثال: جامع عمرو بن العاص، منارة رأس البر"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="سطر واحد يلخص المكان"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="نظرة عامة مفصلة عن المكان وتاريخه وأهميته..."
                className="rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="مثال: ممشى اللسان السياحي، رأس البر"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4" dir="ltr">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-foreground">
                {t("englishName")}
              </label>
              <input
                type="text"
                value={enName}
                onChange={(e) => setEnName(e.target.value)}
                placeholder="e.g. Ras El Bar Lighthouse"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="One sentence summary"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="Detailed description..."
                className="rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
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
                placeholder="e.g. El Lesan Promenade, Ras El Bar"
                className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. Location Picker */}
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <h3 className="font-bold text-base text-foreground border-b border-border/50 pb-3">
          {t("coordinates")}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("latitude")}</label>
            <input
              type="number"
              step="any"
              required
              value={latitude}
              onChange={(e) => setLatitude(Number(e.target.value))}
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-mono text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("longitude")}</label>
            <input
              type="number"
              step="any"
              required
              value={longitude}
              onChange={(e) => setLongitude(Number(e.target.value))}
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-mono text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </div>
        </div>

        <PlaceLocationPicker
          latitude={latitude}
          longitude={longitude}
          onChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />
      </section>

      {/* 4. Contact & Social Information */}
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <h3 className="font-bold text-base text-foreground border-b border-border/50 pb-3">
          {t("contactInfo")}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("phone")}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="057xxxxxxx"
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("email")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@place.com"
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("website")}</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("googleMapsUrl")}</label>
            <input
              type="url"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("facebook")}</label>
            <input
              type="url"
              value={facebook}
              onChange={(e) => setFacebook(e.target.value)}
              placeholder="https://facebook.com/..."
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-foreground">{t("instagram")}</label>
            <input
              type="url"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="https://instagram.com/..."
              className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
              dir="ltr"
            />
          </div>
        </div>
      </section>

      {/* 5. Opening Hours Builder */}
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <h3 className="font-bold text-base text-foreground border-b border-border/50 pb-3">
          {t("openingHours")}
        </h3>

        <div className="flex flex-col gap-3">
          {DAYS.map((day) => {
            const sched = openingHours[day] || { open: "09:00", close: "22:00", closed: false };
            const is24h = sched.open === "00:00" && (sched.close === "23:59" || sched.close === "24:00");

            return (
              <div
                key={day}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 p-3"
              >
                <span className="w-24 text-xs font-bold text-foreground capitalize">
                  {day}
                </span>

                <div className="flex items-center gap-4">
                  {/* Closed Toggle */}
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(sched.closed)}
                      onChange={(e) => {
                        setOpeningHours((prev) => ({
                          ...prev,
                          [day]: { ...sched, closed: e.target.checked },
                        }));
                      }}
                      className="size-3.5 rounded-sm"
                    />
                    <span>{t("closed")}</span>
                  </label>

                  {/* 24h Toggle */}
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={sched.closed}
                      checked={is24h}
                      onChange={(e) => {
                        setOpeningHours((prev) => ({
                          ...prev,
                          [day]: e.target.checked
                            ? { open: "00:00", close: "23:59", closed: false }
                            : { open: "09:00", close: "22:00", closed: false },
                        }));
                      }}
                      className="size-3.5 rounded-sm"
                    />
                    <span>{t("alwaysOpen")}</span>
                  </label>

                  {/* Times inputs */}
                  {!sched.closed && !is24h && (
                    <div className="flex items-center gap-1.5 text-xs" dir="ltr">
                      <input
                        type="time"
                        value={sched.open || "09:00"}
                        onChange={(e) =>
                          setOpeningHours((prev) => ({
                            ...prev,
                            [day]: { ...sched, open: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-border bg-card px-2 py-1 text-xs"
                      />
                      <span>-</span>
                      <input
                        type="time"
                        value={sched.close || "22:00"}
                        onChange={(e) =>
                          setOpeningHours((prev) => ({
                            ...prev,
                            [day]: { ...sched, close: e.target.value },
                          }))
                        }
                        className="rounded-lg border border-border bg-card px-2 py-1 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Media Gallery Uploader / Links */}
      <section className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-xs">
        <h3 className="font-bold text-base text-foreground border-b border-border/50 pb-3">
          {t("media")}
        </h3>

        {/* Add Media Row */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={newMediaType}
            onChange={(e) => setNewMediaType(e.target.value as "IMAGE" | "VIDEO")}
            className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground"
          >
            <option value="IMAGE">{t("image")}</option>
            <option value="VIDEO">{t("video")}</option>
          </select>

          <input
            type="url"
            value={newMediaUrl}
            onChange={(e) => setNewMediaUrl(e.target.value)}
            placeholder={t("mediaUrl")}
            className="h-10 flex-1 min-w-[200px] rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground"
            dir="ltr"
          />

          <input
            type="text"
            value={newMediaTitle}
            onChange={(e) => setNewMediaTitle(e.target.value)}
            placeholder={t("mediaTitle")}
            className="h-10 w-48 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground"
          />

          <button
            type="button"
            onClick={handleAddMedia}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-4 text-xs font-bold text-secondary-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{t("addMedia")}</span>
          </button>
        </div>

        {/* Media Items List */}
        {mediaList.length > 0 && (
          <div className="flex flex-col gap-2 pt-2">
            {mediaList.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-muted/30 p-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.type === "VIDEO" ? (
                    <Video className="size-4 text-primary shrink-0" />
                  ) : (
                    <Camera className="size-4 text-primary shrink-0" />
                  )}
                  <span className="font-semibold text-foreground truncate max-w-xs">
                    {item.title || item.url}
                  </span>
                  <span dir="ltr" className="text-[11px] text-muted-foreground truncate max-w-sm">
                    {item.url}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveMedia(idx)}
                  className="text-destructive hover:opacity-80 p-1 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Submit Button */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-2xl border border-border px-6 py-3 text-xs font-bold text-muted-foreground hover:bg-accent transition-colors cursor-pointer"
        >
          إلغاء
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-3 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90 transition-all cursor-pointer disabled:opacity-70"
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
    </form>
  );
}
