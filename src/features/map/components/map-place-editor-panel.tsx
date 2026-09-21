"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  Compass,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadMedia, validateMediaFile } from "@/lib/api/media";
import { ConfirmDialog } from "./unsaved-changes-dialog";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type { CreatePlaceBody, PlaceDetailView, PlaceFlatView, PlaceMediaInput } from "@/types/api/place";
import type { PlaceStatus } from "@/types/api/enums";

interface MapPlaceEditorPanelProps {
  initialCoords?: [number, number] | null; // [lng, lat]
  existingPlace?: PlaceFlatView | PlaceDetailView | null;
  categories: PlaceCategoryView[];
  onCoordsChange?: (coords: [number, number]) => void;
  onSave: (payload: CreatePlaceBody) => Promise<void>;
  onCancel: () => void;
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

export function MapPlaceEditorPanel({
  initialCoords,
  existingPlace,
  categories,
  onCoordsChange,
  onSave,
  onCancel,
  className,
}: MapPlaceEditorPanelProps) {
  const t = useTranslations("map");
  const st = useTranslations("studio.places");

  const isEditing = Boolean(existingPlace);

  // Form State
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  // Metadata
  const [status, setStatus] = useState<PlaceStatus>(
    existingPlace?.status || "PUBLISHED",
  );
  const [categoryId, setCategoryId] = useState(
    existingPlace?.category?.id || categories[0]?.id || "",
  );
  const [isFeatured, setIsFeatured] = useState(existingPlace?.isFeatured || false);
  const [isVerified, setIsVerified] = useState(existingPlace?.isVerified || false);

  // Coordinates (lat, lng)
  const [latitude, setLatitude] = useState<number>(
    existingPlace?.latitude ?? initialCoords?.[1] ?? 31.4172,
  );
  const [longitude, setLongitude] = useState<number>(
    existingPlace?.longitude ?? initialCoords?.[0] ?? 31.8144,
  );

  // Arabic Content
  const [arName, setArName] = useState(existingPlace?.name || "");
  const [arShortDesc, setArShortDesc] = useState(
    existingPlace?.shortDescription || "",
  );
  const [arDesc, setArDesc] = useState(
    (existingPlace as PlaceDetailView)?.description || "",
  );
  const [arAddress, setArAddress] = useState(existingPlace?.address || "");

  // English Content
  const [enName, setEnName] = useState("");
  const [enShortDesc, setEnShortDesc] = useState("");
  const [enDesc, setEnDesc] = useState("");
  const [enAddress, setEnAddress] = useState("");

  // Contact Info
  const [phone, setPhone] = useState(existingPlace?.phone || "");
  const [email, setEmail] = useState((existingPlace as PlaceDetailView)?.email || "");
  const [website, setWebsite] = useState(
    (existingPlace as PlaceDetailView)?.website || "",
  );
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    existingPlace?.googleMapsUrl || "",
  );
  const [facebook, setFacebook] = useState(
    (existingPlace as PlaceDetailView)?.facebook || "",
  );
  const [instagram, setInstagram] = useState(
    (existingPlace as PlaceDetailView)?.instagram || "",
  );

  // Structured Opening Hours
  const [openingHours, setOpeningHours] = useState<Record<string, any>>(
    (existingPlace as PlaceDetailView)?.openingHours || {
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
    (existingPlace as PlaceDetailView)?.media?.map((m) => ({
      type: m.type,
      provider: m.provider,
      url: m.url,
      title: m.title || undefined,
      caption: m.caption || undefined,
    })) || [],
  );

  const [newMediaUrl, setNewMediaUrl] = useState("");
  const [newMediaType, setNewMediaType] = useState<"IMAGE" | "VIDEO">("IMAGE");

  // Sync coords whenever initialCoords updates from map drag or selection (both on create and update!)
  useEffect(() => {
    if (initialCoords && initialCoords.length === 2) {
      setLatitude(Number(initialCoords[1].toFixed(6)));
      setLongitude(Number(initialCoords[0].toFixed(6)));
    }
  }, [initialCoords]);

  // Dirty detection
  const isDirty = Boolean(
    arName.trim() ||
      enName.trim() ||
      phone.trim() ||
      mediaList.length > 0 ||
      arShortDesc.trim(),
  );

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowUnsavedDialog(true);
    } else {
      onCancel();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    try {
      validateMediaFile(file);
      setIsUploadingMedia(true);
      const uploaded = await uploadMedia(file);

      setMediaList((prev) => [
        ...prev,
        {
          type: "IMAGE",
          provider: "UPLOAD",
          url: uploaded.url,
          title: file.name,
          sortOrder: prev.length + 1,
        },
      ]);
      toast.success(st("mediaUploaded") || "Media uploaded successfully");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload media");
    } finally {
      setIsUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleAddMediaUrl = () => {
    if (!newMediaUrl.trim()) return;
    const isYt =
      newMediaUrl.includes("youtube.com") || newMediaUrl.includes("youtu.be");

    setMediaList((prev) => [
      ...prev,
      {
        type: newMediaType,
        provider: isYt ? "YOUTUBE" : "EXTERNAL",
        url: newMediaUrl.trim(),
        sortOrder: prev.length + 1,
      },
    ]);
    setNewMediaUrl("");
  };

  const handleRemoveMedia = (index: number) => {
    setMediaList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!arName.trim()) {
      toast.error(st("arabicName") || "Arabic Name is required");
      return;
    }

    if (!categoryId) {
      toast.error(st("category") || "Category is required");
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

      await onSave(payload);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save place");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "pointer-events-auto flex flex-col rounded-3xl border border-white/20 dark:border-white/10 bg-background/85 dark:bg-background/90 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full max-w-[calc(100vw-1.5rem)] sm:w-[440px] md:w-[480px] max-h-full overflow-hidden z-30 shrink-0",
          className,
        )}
      >
        {/* Fixed Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/15 dark:border-white/10 px-4 sm:px-5 py-3 sm:py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/25">
              <MapPin className="size-4" />
            </div>
            <h3 className="font-bold font-heading text-sm text-foreground">
              {isEditing ? t("editPlace") : t("addPlace")}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleAttemptClose}
            className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md transition-colors cursor-pointer shadow-none"
            aria-label={t("close")}
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Scrollable Form Body */}
          <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain px-4 sm:px-5 py-4 flex flex-col gap-4">
          {/* Category & Status Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-foreground">
                {st("category")} *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-9 rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-2.5 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20 backdrop-blur-md"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-foreground">
                {st("status")}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PlaceStatus)}
                className="h-9 rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-2.5 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20 backdrop-blur-md"
              >
                <option value="PUBLISHED">{st("statusPublished")}</option>
                <option value="DRAFT">{st("statusDraft")}</option>
                <option value="ARCHIVED">{st("statusArchived")}</option>
              </select>
            </div>
          </div>

          {/* Map Visibility & Importance Section */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-white/15 dark:border-white/10 bg-background/50 dark:bg-background/40 p-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Compass className="size-3.5 text-primary" />
                {st("mapVisibility")}
              </span>
              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-muted-foreground hover:text-foreground">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="size-3 rounded-sm border-white/20 text-primary focus:ring-primary/20"
                />
                <span>{st("verified")}</span>
              </label>
            </div>

            <div className="flex flex-col gap-1.5 pt-0.5">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {st("importance")}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsFeatured(true)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all border",
                    isFeatured
                      ? "border-primary/50 bg-primary/15 text-primary shadow-none"
                      : "border-white/10 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-background/80",
                  )}
                >
                  <span className={cn("size-2 rounded-full", isFeatured ? "bg-primary animate-pulse" : "bg-muted-foreground/40")} />
                  {st("importanceImportant")}
                </button>

                <button
                  type="button"
                  onClick={() => setIsFeatured(false)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all border",
                    !isFeatured
                      ? "border-primary/50 bg-primary/15 text-primary shadow-none"
                      : "border-white/10 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-background/80",
                  )}
                >
                  <span className={cn("size-2 rounded-full", !isFeatured ? "bg-primary" : "bg-muted-foreground/40")} />
                  {st("importanceNormal")}
                </button>
              </div>
              <p className="text-[10.5px] leading-tight text-muted-foreground/80 pt-0.5">
                {st("mapVisibilityHint")}
              </p>
            </div>
          </div>

          {/* Bilingual Content Tabs */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-3 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold text-foreground">
                {st("basicInfo")}
              </span>
              <div className="flex rounded-xl bg-background/60 p-0.5 text-[11px] font-bold border border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveTab("ar")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg transition-colors cursor-pointer",
                    activeTab === "ar"
                      ? "bg-primary text-white"
                      : "text-muted-foreground",
                  )}
                >
                  العربية (AR)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("en")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg transition-colors cursor-pointer",
                    activeTab === "en"
                      ? "bg-primary text-white"
                      : "text-muted-foreground",
                  )}
                >
                  English (EN)
                </button>
              </div>
            </div>

            {activeTab === "ar" ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("arabicName")} *
                  </label>
                  <input
                    type="text"
                    required
                    value={arName}
                    onChange={(e) => setArName(e.target.value)}
                    placeholder="مثال: محطة قطار دمياط"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("arabicShortDesc")}
                  </label>
                  <input
                    type="text"
                    value={arShortDesc}
                    onChange={(e) => setArShortDesc(e.target.value)}
                    placeholder="وصف مختصر للمكان"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("arabicDesc")}
                  </label>
                  <textarea
                    rows={2}
                    value={arDesc}
                    onChange={(e) => setArDesc(e.target.value)}
                    placeholder="معلومات وتفاصيل كاملة..."
                    className="w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 p-2 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("arabicAddress")}
                  </label>
                  <input
                    type="text"
                    value={arAddress}
                    onChange={(e) => setArAddress(e.target.value)}
                    placeholder="مثال: ميدان الشهابية، دمياط"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("englishName")}
                  </label>
                  <input
                    type="text"
                    value={enName}
                    onChange={(e) => setEnName(e.target.value)}
                    placeholder="e.g. Damietta Train Station"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("englishShortDesc")}
                  </label>
                  <input
                    type="text"
                    value={enShortDesc}
                    onChange={(e) => setEnShortDesc(e.target.value)}
                    placeholder="Short summary for preview"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("englishDesc")}
                  </label>
                  <textarea
                    rows={2}
                    value={enDesc}
                    onChange={(e) => setEnDesc(e.target.value)}
                    placeholder="Detailed information..."
                    className="w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 p-2 text-xs text-foreground leading-relaxed focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-foreground">
                    {st("englishAddress")}
                  </label>
                  <input
                    type="text"
                    value={enAddress}
                    onChange={(e) => setEnAddress(e.target.value)}
                    placeholder="e.g. Shehabia Square, Damietta"
                    className="h-9 w-full rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Coordinates (Synchronized with Map Pin) */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-3 backdrop-blur-md">
            <span className="text-xs font-bold text-foreground">
              {t("coordinatesSelected")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {st("latitude")}
                </label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setLatitude(val);
                    onCoordsChange?.([longitude, val]);
                  }}
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2.5 text-xs font-mono text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {st("longitude")}
                </label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setLongitude(val);
                    onCoordsChange?.([val, latitude]);
                  }}
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2.5 text-xs font-mono text-foreground"
                />
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-3 backdrop-blur-md">
            <span className="text-xs font-bold text-foreground">
              {st("contactInfo")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {st("phone")}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="057xxxxxxx"
                  dir="ltr"
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2.5 text-xs text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {st("website")}
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2.5 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          {/* Media / Gallery */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-3 backdrop-blur-md">
            <span className="text-xs font-bold text-foreground">
              {st("media")}
            </span>

            {/* Upload or Link Row */}
            <div className="flex items-center gap-2">
              <label className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 p-2 text-xs font-bold text-primary cursor-pointer transition-colors">
                <Upload className="size-3.5" />
                <span>{isUploadingMedia ? "..." : st("uploadMedia")}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingMedia}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <div className="flex items-center gap-1 flex-1">
                <input
                  type="url"
                  value={newMediaUrl}
                  onChange={(e) => setNewMediaUrl(e.target.value)}
                  placeholder="URL..."
                  dir="ltr"
                  className="h-8 w-full rounded-xl border border-white/15 bg-background/60 px-2 text-xs text-foreground"
                />
                <button
                  type="button"
                  onClick={handleAddMediaUrl}
                  className="rounded-xl bg-primary/15 text-primary border border-primary/25 size-8 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Media Items Previews */}
            {mediaList.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {mediaList.map((m, i) => (
                  <div
                    key={i}
                    className="relative aspect-video rounded-xl border border-white/15 bg-muted/40 p-1 flex flex-col justify-between overflow-hidden group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.url}
                      alt={m.title || "Media"}
                      className="absolute inset-0 size-full object-cover"
                    />
                    <div className="relative flex justify-end z-10">
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia(i)}
                        className="rounded-full bg-black/60 p-1 text-white hover:bg-destructive transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          </div>

          {/* Sticky/Pinned Action Bar Footer */}
          <div className="shrink-0 flex items-center justify-end gap-2.5 px-4 sm:px-5 py-3 border-t border-white/15 dark:border-white/10 bg-background/80 dark:bg-background/90 backdrop-blur-md">
            <button
              type="button"
              onClick={handleAttemptClose}
              className="rounded-xl border border-white/15 dark:border-white/10 bg-background/50 px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-background/80 hover:text-foreground transition-colors shadow-none cursor-pointer"
            >
              {t("close")}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-none hover:bg-primary/90 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{st("saving")}</span>
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  <span>{st("save")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        isOpen={showUnsavedDialog}
        type="unsaved"
        onConfirm={() => {
          setShowUnsavedDialog(false);
          onCancel();
        }}
        onCancel={() => setShowUnsavedDialog(false)}
      />
    </>
  );
}
