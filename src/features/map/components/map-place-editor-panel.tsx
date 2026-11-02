"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock,
  Compass,
  FileText,
  Globe,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadMedia, validateMediaFile } from "@/lib/api/media";
import { ConfirmDialog } from "./unsaved-changes-dialog";
import type { PlaceCategoryView } from "@/types/api/place-category";
import type {
  CreatePlaceBody,
  PlaceDetailView,
  PlaceFlatView,
  PlaceMediaInput,
} from "@/types/api/place";
import type { PlaceStatus } from "@/types/api/enums";

interface MapPlaceEditorPanelProps {
  initialCoords?: [number, number] | null; // [lng, lat]
  existingPlace?: PlaceFlatView | PlaceDetailView | null;
  categories: PlaceCategoryView[];
  onCoordsChange?: (coords: [number, number]) => void;
  onSave: (payload: CreatePlaceBody) => Promise<void>;
  onCancel: () => void;
  onStartReSelectCoords?: () => void;
  fromStudio?: boolean;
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

type DaySchedule = { open?: string; close?: string; closed?: boolean };

export function MapPlaceEditorPanel({
  initialCoords,
  existingPlace,
  categories,
  onCoordsChange,
  onSave,
  onCancel,
  onStartReSelectCoords,
  fromStudio,
  className,
}: MapPlaceEditorPanelProps) {
  const locale = useLocale();
  const t = useTranslations("map");
  const st = useTranslations("studio.places");
  const tp = useTranslations("places");

  const isEditing = Boolean(existingPlace);

  // Stepper State (4 Steps)
  // Step 1: التصنيف والحالة والأهمية وإعادة تحديد الموقع
  // Step 2: المحتوى والترجمة
  // Step 3: التواصل وساعات العمل
  // Step 4: معرض الوسائط
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  // ── Form State ──────────────────────────────────────────────────────────
  // Metadata & Classification
  const [status, setStatus] = useState<PlaceStatus>(
    existingPlace?.status || "PUBLISHED",
  );
  const [categoryId, setCategoryId] = useState(
    existingPlace?.category?.id || categories[0]?.id || "",
  );
  const [isFeatured, setIsFeatured] = useState(existingPlace?.isFeatured || false);
  const [isVerified, setIsVerified] = useState(existingPlace?.isVerified || false);

  // Coordinates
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
  const [openingHours, setOpeningHours] = useState<Record<string, DaySchedule>>(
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

  // Sync coords whenever initialCoords updates from map drag/click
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
      arShortDesc.trim() ||
      arAddress.trim(),
  );

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowUnsavedDialog(true);
    } else {
      onCancel();
    }
  };

  // ── Step Completion Analysis ──────────────────────────────────────────
  const stepStatus = useMemo(() => {
    // Step 1: Classification & Status
    const s1Complete = Boolean(categoryId);
    const s1Missing: { label: string; step: number }[] = [];
    if (!categoryId) s1Missing.push({ label: st("category"), step: 1 });

    // Step 2: Content (arName strictly required)
    const s2HasRequired = arName.trim() !== "";
    const s2Complete = s2HasRequired && arShortDesc.trim() !== "" && arAddress.trim() !== "";
    const s2Missing: { label: string; step: number }[] = [];
    if (!arName.trim()) s2Missing.push({ label: st("arabicName"), step: 2 });
    if (!arAddress.trim()) s2Missing.push({ label: st("arabicAddress"), step: 2 });
    if (!arShortDesc.trim()) s2Missing.push({ label: st("arabicShortDesc"), step: 2 });

    // Step 3: Contact & Hours
    const s3Complete =
      Boolean(phone.trim()) ||
      Boolean(email.trim()) ||
      Boolean(website.trim()) ||
      Boolean(googleMapsUrl.trim());
    const s3Missing: { label: string; step: number }[] = [];
    if (!s3Complete) s3Missing.push({ label: st("phone"), step: 3 });

    // Step 4: Media
    const s4Complete = mediaList.length > 0;
    const s4Missing: { label: string; step: number }[] = [];
    if (!s4Complete) s4Missing.push({ label: st("media"), step: 4 });

    // Points calculation (Total 4)
    let completedPoints = 0;
    if (s1Complete) completedPoints += 1;
    if (s2Complete) completedPoints += 1;
    else if (s2HasRequired) completedPoints += 0.5;
    if (s3Complete) completedPoints += 1;
    if (s4Complete) completedPoints += 1;

    const percent = Math.round((completedPoints / 4) * 100);

    const allMissing = [...s1Missing, ...s2Missing, ...s3Missing, ...s4Missing];

    return {
      step1: { complete: s1Complete, hasRequired: Boolean(categoryId) },
      step2: { complete: s2Complete, hasRequired: s2HasRequired },
      step3: { complete: s3Complete, hasRequired: true },
      step4: { complete: s4Complete, hasRequired: true },
      percent,
      missing: allMissing,
    };
  }, [
    categoryId,
    arName,
    arAddress,
    arShortDesc,
    phone,
    email,
    website,
    googleMapsUrl,
    mediaList.length,
    st,
  ]);

  const stepList = [
    { id: 1, title: st("stepBasic"), icon: Layers, status: stepStatus.step1 },
    { id: 2, title: st("stepContent"), icon: FileText, status: stepStatus.step2 },
    { id: 3, title: st("stepContact"), icon: Phone, status: stepStatus.step3 },
    { id: 4, title: st("stepMedia"), icon: Camera, status: stepStatus.step4 },
  ];

  // ── Multi-Media Upload ───────────────────────────────────────────────────────
  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = e.target.files;
    if (!rawFiles || rawFiles.length === 0) return;

    const fileList = Array.from(rawFiles);
    const validFiles: File[] = [];

    for (const file of fileList) {
      try {
        validateMediaFile(file);
        validFiles.push(file);
      } catch (err) {
        const message = err instanceof Error ? err.message : st("uploadFailed");
        toast.error(`${file.name}: ${message}`);
      }
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    setIsUploadingMedia(true);
    setUploadProgress({ current: 0, total: validFiles.length });

    try {
      let completed = 0;
      const uploadPromises = validFiles.map(async (file, idx) => {
        try {
          const uploaded = await uploadMedia(file);
          completed += 1;
          setUploadProgress({ current: completed, total: validFiles.length });
          return {
            success: true as const,
            file,
            uploaded,
            index: idx,
          };
        } catch (error) {
          completed += 1;
          setUploadProgress({ current: completed, total: validFiles.length });
          return {
            success: false as const,
            file,
            error,
            index: idx,
          };
        }
      });

      const results = await Promise.all(uploadPromises);
      const successful = results.filter((r) => r.success && r.uploaded);
      const failed = results.filter((r) => !r.success);

      if (successful.length > 0) {
        setMediaList((prev) => {
          const newItems: PlaceMediaInput[] = successful.map((r, i) => ({
            type: "IMAGE",
            provider: "UPLOAD",
            url: r.uploaded!.url,
            title: r.file.name,
            sortOrder: prev.length + i + 1,
          }));
          return [...prev, ...newItems];
        });

        if (successful.length === 1 && validFiles.length === 1) {
          toast.success(st("mediaUploaded"));
        } else {
          toast.success(st("multiUploadSuccess", { count: successful.length }));
        }
      }

      if (failed.length > 0) {
        failed.forEach((f) => {
          const msg = f.error instanceof Error ? f.error.message : st("uploadFailed");
          toast.error(`${f.file.name}: ${msg}`);
        });
      }
    } finally {
      setIsUploadingMedia(false);
      setUploadProgress(null);
      e.target.value = "";
    }
  };

  const handleFileUpload = handleMultiFileUpload;

  const handleSetAsCover = (index: number) => {
    if (index === 0) return;
    setMediaList((prev) => {
      const selected = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [selected, ...rest].map((item, idx) => ({
        ...item,
        sortOrder: idx + 1,
      }));
    });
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

  // ── Form Submission ────────────────────────────────────────────────────
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!arName.trim()) {
      setCurrentStep(2);
      toast.error(st("arabicNameRequired"));
      return;
    }

    if (!categoryId) {
      setCurrentStep(1);
      toast.error(st("categoryRequired"));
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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : st("saveFailed");
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "pointer-events-auto flex flex-col rounded-3xl border border-white/20 dark:border-white/10 bg-background/90 dark:bg-background/95 shadow-2xl backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full max-w-[calc(100vw-1.5rem)] sm:w-[460px] md:w-[500px] max-h-[min(88vh,720px)] sm:max-h-[calc(100dvh-6rem)] overflow-hidden z-30 shrink-0",
          className,
        )}
      >
        {/* ── 1. HEADER WITH QUICK SAVE & CLOSE ───────────────────────── */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/15 dark:border-white/10 px-4 sm:px-5 py-3 sm:py-3.5 bg-background/50 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/25">
              <MapPin className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold font-heading text-sm text-foreground truncate">
                  {isEditing
                    ? ((locale === "ar" ? arName || enName : enName || arName)
                        ? st("editPrefix", {
                            name: locale === "ar" ? arName || enName : enName || arName,
                          })
                        : t("editPlace"))
                    : t("addPlace")}
                </h3>
                {fromStudio && (
                  <span className="shrink-0 rounded-full bg-primary/10 border border-primary/20 px-1.5 py-0.2 text-[9px] font-bold text-primary">
                    {st("studioBadge")}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground font-mono truncate">
                {latitude.toFixed(4)}, {longitude.toFixed(4)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Top Quick Save Button */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit()}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-3 text-xs font-bold shadow-xs hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>{isSubmitting ? st("saving") : t("save")}</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={handleAttemptClose}
              className="flex size-8 items-center justify-center rounded-xl border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md transition-colors cursor-pointer"
              aria-label={t("close")}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* ── 2. STEPPER NAVIGATION TABS & COMPLETION ──────────────────── */}
        <div className="shrink-0 border-b border-border/50 bg-background/50 dark:bg-background/40 backdrop-blur-md px-3 sm:px-4 py-2.5 space-y-2">
          {/* Segmented Pill Track with Simple Border & No Shadow */}
          <div className="relative flex items-center p-1 rounded-2xl bg-muted/40 dark:bg-muted/20 border border-border/60">
            {/* Animated Active Pill Indicator (No Shadow) */}
            <div
              className="absolute top-1 bottom-1 rounded-xl bg-background dark:bg-card border border-border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none"
              style={{
                width: "calc(25% - 2px)",
                insetInlineStart: `calc(${currentStep - 1} * 25% + 1px)`,
              }}
            />

            {stepList.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isDone = step.status.complete;
              const hasReq = step.status.hasRequired;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className="relative z-10 flex-1 flex flex-col items-center justify-center gap-1 py-1.5 px-0.5 rounded-xl text-center transition-all duration-200 cursor-pointer group focus-visible:outline-none"
                >
                  <div className="relative flex items-center justify-center">
                    <div
                      className={cn(
                        "flex size-6 sm:size-7 items-center justify-center rounded-lg transition-all duration-300",
                        isActive
                          ? "bg-primary text-primary-foreground border border-primary/40"
                          : isDone
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                            : !hasReq
                              ? "bg-destructive/15 text-destructive border border-destructive/30 animate-pulse"
                              : "bg-muted/70 text-muted-foreground group-hover:text-foreground group-hover:bg-muted/90",
                      )}
                    >
                      {isDone && !isActive ? (
                        <Check className="size-3.5 stroke-[2.5]" />
                      ) : (
                        <Icon className="size-3.5" />
                      )}
                    </div>

                    {!hasReq && !isDone && (
                      <span className="absolute -top-1 -end-1 size-2 rounded-full bg-destructive ring-2 ring-background animate-pulse" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "text-[10px] leading-tight truncate w-full transition-colors duration-200",
                      isActive
                        ? "text-foreground font-bold"
                        : "text-muted-foreground group-hover:text-foreground font-medium",
                    )}
                  >
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Completeness Card & Missing Chips */}
          <div className="rounded-xl border border-border/50 bg-background/50 dark:bg-background/30 p-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <Sparkles className="size-3 text-primary" />
                <span>{st("completeness")}</span>
              </div>
              <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/25 px-2 py-0.5 text-[10px] font-bold text-primary font-mono">
                {stepStatus.percent}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-muted/70 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500 ease-out",
                  stepStatus.percent >= 80
                    ? "bg-emerald-500"
                    : stepStatus.percent >= 50
                      ? "bg-amber-500"
                      : "bg-primary",
                )}
                style={{ width: `${stepStatus.percent}%` }}
              />
            </div>

            {/* Clickable Missing Chips with Clean Borders */}
            {stepStatus.missing.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                <span className="text-[10px] text-muted-foreground shrink-0 font-medium">
                  {st("remaining")}
                </span>
                {stepStatus.missing.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentStep(item.step)}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-background hover:bg-primary hover:text-white px-2 py-0.5 text-[9px] font-bold text-primary shrink-0 transition-all duration-200 cursor-pointer"
                  >
                    <span>+</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── 3. FORM BODY WITH STEP VIEWS ─────────────────────────────── */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain px-4 sm:px-5 py-3.5 space-y-4">
            {/* ═════════ STEP 1: CLASSIFICATION & COORDINATES ═════════ */}
            {currentStep === 1 && (
              <div className="space-y-3.5 animate-in fade-in-50 slide-in-from-bottom-2 duration-300 ease-out">
                {/* Location summary & "تغيير الموقع على الخريطة" */}
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Compass className="size-3.5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[10px] font-bold text-foreground">
                        {st("pointLocationOnMap")}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono truncate">
                        {st("latLabel")}: {latitude.toFixed(5)} · {st("lngLabel")}: {longitude.toFixed(5)}
                      </span>
                    </div>
                  </div>

                  {onStartReSelectCoords && (
                    <button
                      type="button"
                      onClick={onStartReSelectCoords}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-primary/30 bg-background/80 hover:bg-primary hover:text-white px-2.5 py-1 text-[11px] font-bold text-primary transition-colors cursor-pointer shadow-2xs"
                    >
                      <RotateCcw className="size-3" />
                      <span>{st("changeLocation")}</span>
                    </button>
                  )}
                </div>

                {/* Category & Status */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {st("category")} *
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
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
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    >
                      <option value="PUBLISHED">{st("statusPublished")}</option>
                      <option value="DRAFT">{st("statusDraft")}</option>
                      <option value="ARCHIVED">{st("statusArchived")}</option>
                    </select>
                  </div>
                </div>

                {/* Map Importance (Normal / Important) */}
                <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-muted/20 p-3">
                  <span className="text-[11px] font-bold text-foreground">
                    {st("importance")}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFeatured(true)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer",
                        isFeatured
                          ? "border-primary bg-primary/15 text-primary shadow-xs"
                          : "border-border/60 bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          isFeatured ? "bg-primary animate-pulse" : "bg-muted-foreground/40",
                        )}
                      />
                      <span>{st("importanceImportant")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFeatured(false)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer",
                        !isFeatured
                          ? "border-primary bg-primary/15 text-primary shadow-xs"
                          : "border-border/60 bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          !isFeatured ? "bg-primary" : "bg-muted-foreground/40",
                        )}
                      />
                      <span>{st("importanceNormal")}</span>
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {st("mapVisibilityHint")}
                  </p>
                </div>

                {/* Verification Checkbox */}
                <label className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/50 p-2.5 cursor-pointer hover:bg-background/80 transition-colors">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="size-4 rounded border-border text-primary focus:ring-primary/25"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-foreground">
                      {st("isVerified")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {st("verifiedHint")}
                    </span>
                  </div>
                </label>
              </div>
            )}

            {/* ═════════ STEP 2: CONTENT & TRANSLATION ═════════════════ */}
            {currentStep === 2 && (
              <div className="space-y-3.5 animate-in fade-in-50 slide-in-from-bottom-2 duration-300 ease-out">
                {/* Language Switcher Tabs */}
                <div className="relative flex rounded-2xl bg-muted/40 dark:bg-muted/20 p-1 border border-border/60">
                  {/* Sliding capsule indicator */}
                  <div
                    className="absolute top-1 bottom-1 rounded-xl bg-background dark:bg-card border border-border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none"
                    style={{
                      width: "calc(50% - 2px)",
                      insetInlineStart: activeTab === "ar" ? "2px" : "calc(50% + 1px)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setActiveTab("ar")}
                    className={cn(
                      "relative z-10 flex-1 py-1.5 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer text-center",
                      activeTab === "ar"
                        ? "text-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {st("arabicTab")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("en")}
                    className={cn(
                      "relative z-10 flex-1 py-1.5 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer text-center",
                      activeTab === "en"
                        ? "text-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {st("englishTab")}
                  </button>
                </div>

                {activeTab === "ar" ? (
                  <div className="space-y-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-foreground">
                        {st("arabicName")} *
                      </label>
                      <input
                        type="text"
                        value={arName}
                        onChange={(e) => setArName(e.target.value)}
                        placeholder={st("namePlaceholderAr")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                        required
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
                        placeholder={st("addressPlaceholderAr")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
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
                        placeholder={st("shortDescPlaceholderAr")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-foreground">
                        {st("arabicDesc")}
                      </label>
                      <textarea
                        rows={3}
                        value={arDesc}
                        onChange={(e) => setArDesc(e.target.value)}
                        placeholder={st("descPlaceholderAr")}
                        className="w-full rounded-xl border border-border/80 bg-background/70 p-2.5 text-xs text-foreground leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-foreground">
                        {st("englishName")}
                      </label>
                      <input
                        type="text"
                        value={enName}
                        onChange={(e) => setEnName(e.target.value)}
                        placeholder={st("namePlaceholderEn")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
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
                        placeholder={st("addressPlaceholderEn")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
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
                        placeholder={st("shortDescPlaceholderEn")}
                        className="h-9 w-full rounded-xl border border-border/80 bg-background/70 px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-foreground">
                        {st("englishDesc")}
                      </label>
                      <textarea
                        rows={3}
                        value={enDesc}
                        onChange={(e) => setEnDesc(e.target.value)}
                        placeholder={st("descPlaceholderEn")}
                        className="w-full rounded-xl border border-border/80 bg-background/70 p-2.5 text-xs text-foreground leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ═════════ STEP 3: CONTACT & SCHEDULE ════════════════════ */}
            {currentStep === 3 && (
              <div className="space-y-3.5 animate-in fade-in-50 slide-in-from-bottom-2 duration-300 ease-out">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground flex items-center gap-1">
                      <Phone className="size-3 text-primary" />
                      <span>{st("phone")}</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="057xxxxxxx"
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground flex items-center gap-1">
                      <Mail className="size-3 text-primary" />
                      <span>{st("email")}</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="info@domyat.com"
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground flex items-center gap-1">
                      <Globe className="size-3 text-primary" />
                      <span>{st("website")}</span>
                    </label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://example.com"
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground flex items-center gap-1">
                      <Navigation className="size-3 text-primary" />
                      <span>{st("googleMapsUrl")}</span>
                    </label>
                    <input
                      type="url"
                      value={googleMapsUrl}
                      onChange={(e) => setGoogleMapsUrl(e.target.value)}
                      placeholder="https://maps.google.com/..."
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {st("facebook")}
                    </label>
                    <input
                      type="url"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      placeholder="https://facebook.com/..."
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {st("instagram")}
                    </label>
                    <input
                      type="url"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="https://instagram.com/..."
                      dir="ltr"
                      className="h-9 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>
                </div>

                {/* 7-Day Weekly Schedule */}
                <div className="space-y-2 pt-2 border-t border-border/50">
                  <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-primary" />
                    <span>{st("openingHours")}</span>
                  </span>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto scrollbar-thin rounded-xl border border-border/60 bg-background/50 p-2">
                    {DAYS.map((day) => {
                      const daySchedule = openingHours[day] || {
                        open: "09:00",
                        close: "22:00",
                        closed: false,
                      };
                      return (
                        <div
                          key={day}
                          className="flex items-center justify-between gap-2 py-1 border-b border-border/30 last:border-0 text-xs"
                        >
                          <span className="w-20 font-bold text-foreground capitalize">
                            {tp(`days.${day}`)}
                          </span>

                          <div className="flex items-center gap-1.5 flex-1 justify-end">
                            {daySchedule.closed ? (
                              <span className="text-[11px] font-semibold text-destructive px-2 py-0.5 rounded-md bg-destructive/10">
                                {st("closed")}
                              </span>
                            ) : (
                              <>
                                <input
                                  type="time"
                                  value={daySchedule.open || "09:00"}
                                  onChange={(e) =>
                                    setOpeningHours((prev) => ({
                                      ...prev,
                                      [day]: { ...prev[day], open: e.target.value },
                                    }))
                                  }
                                  className="h-7 w-20 rounded-lg border border-border/80 bg-background px-1 text-[11px] text-foreground text-center"
                                />
                                <span className="text-muted-foreground text-[10px]">-</span>
                                <input
                                  type="time"
                                  value={daySchedule.close || "22:00"}
                                  onChange={(e) =>
                                    setOpeningHours((prev) => ({
                                      ...prev,
                                      [day]: { ...prev[day], close: e.target.value },
                                    }))
                                  }
                                  className="h-7 w-20 rounded-lg border border-border/80 bg-background px-1 text-[11px] text-foreground text-center"
                                />
                              </>
                            )}

                            <label className="flex items-center gap-1 text-[10px] text-muted-foreground cursor-pointer ps-1">
                              <input
                                type="checkbox"
                                checked={daySchedule.closed || false}
                                onChange={(e) =>
                                  setOpeningHours((prev) => ({
                                    ...prev,
                                    [day]: { ...prev[day], closed: e.target.checked },
                                  }))
                                }
                                className="size-3 rounded border-border"
                              />
                              <span>{st("closed")}</span>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ═════════ STEP 4: MEDIA GALLERY ═════════════════════════ */}
            {currentStep === 4 && (
              <div className="space-y-3.5 animate-in fade-in-50 slide-in-from-bottom-2 duration-300 ease-out">
                {/* Upload Section */}
                <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-3.5 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <Camera className="size-6 text-primary" />
                    <span className="text-xs font-bold text-foreground">
                      {st("uploadMediaTitle")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {st("mediaFileLimits")}
                    </span>
                  </div>

                  <label className="mx-auto mt-1 inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-3.5 text-xs font-bold hover:bg-primary/90 cursor-pointer transition-colors shadow-xs">
                    {isUploadingMedia ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    <span>
                      {isUploadingMedia
                        ? uploadProgress
                          ? st("uploadingCount", {
                              current: uploadProgress.current,
                              total: uploadProgress.total,
                            })
                          : st("uploading")
                        : st("chooseImage")}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingMedia}
                      onChange={handleMultiFileUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadProgress && isUploadingMedia && (
                    <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary">
                      <Loader2 className="size-3 animate-spin" />
                      <span>
                        {st("uploadingCount", {
                          current: uploadProgress.current,
                          total: uploadProgress.total,
                        })}
                      </span>
                    </div>
                  )}
                </div>

                {/* External URL Adder */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold text-foreground">
                    {st("orExternalUrl")}
                  </span>
                  <div className="flex gap-1.5">
                    <select
                      value={newMediaType}
                      onChange={(e) => setNewMediaType(e.target.value as "IMAGE" | "VIDEO")}
                      className="h-8 rounded-xl border border-border/80 bg-background/70 px-2 text-[11px] font-bold text-foreground shrink-0"
                    >
                      <option value="IMAGE">{st("image")}</option>
                      <option value="VIDEO">{st("video")}</option>
                    </select>

                    <input
                      type="url"
                      value={newMediaUrl}
                      onChange={(e) => setNewMediaUrl(e.target.value)}
                      placeholder={st("externalUrlPlaceholder")}
                      className="h-8 flex-1 rounded-xl border border-border/80 bg-background/70 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />

                    <button
                      type="button"
                      onClick={handleAddMediaUrl}
                      disabled={!newMediaUrl.trim()}
                      className="inline-flex h-8 items-center gap-1 rounded-xl bg-muted hover:bg-accent text-foreground px-2.5 text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3" />
                      <span>{st("add")}</span>
                    </button>
                  </div>
                </div>

                {/* Media Grid */}
                {mediaList.length > 0 ? (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-foreground">
                      {st("attachedMedia", { count: mediaList.length })}
                    </span>
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto scrollbar-thin">
                      {mediaList.map((m, idx) => (
                        <div
                          key={idx}
                          className="group relative flex flex-col rounded-xl border border-border/60 bg-background/60 p-1.5 overflow-hidden shadow-2xs"
                        >
                          <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                            {m.type === "IMAGE" ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={m.url}
                                alt={m.title || `${st("mediaItem")} ${idx + 1}`}
                                className="size-full object-cover"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1 text-muted-foreground">
                                <Video className="size-5 text-primary" />
                                <span className="text-[9px]">{st("video")}</span>
                              </div>
                            )}

                            {/* Cover indicator or Set as Cover */}
                            {m.type === "IMAGE" && (
                              idx === 0 ? (
                                <span className="absolute top-1 start-1 flex items-center gap-1 rounded-md bg-amber-500/90 text-white px-1.5 py-0.5 text-[9px] font-bold shadow-xs backdrop-blur-xs">
                                  <Star className="size-2.5 fill-white" />
                                  <span>{st("coverPhoto")}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetAsCover(idx)}
                                  title={st("setAsCover")}
                                  className="absolute top-1 start-1 flex items-center gap-1 rounded-md bg-black/60 text-white/90 hover:bg-black/85 hover:text-white px-1.5 py-0.5 text-[9px] font-medium backdrop-blur-xs transition-colors cursor-pointer"
                                >
                                  <Star className="size-2.5" />
                                  <span>{st("setAsCover")}</span>
                                </button>
                              )
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveMedia(idx)}
                              className="absolute top-1 end-1 flex size-6 items-center justify-center rounded-lg bg-destructive/80 text-white hover:bg-destructive shadow-xs transition-colors cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                          <span className="text-[10px] text-muted-foreground truncate px-1 pt-1">
                            {m.title || `${st("mediaItem")} ${idx + 1}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border/50 bg-muted/20 p-4 text-center text-muted-foreground text-xs">
                    {st("noMediaYet")}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── 4. STICKY BOTTOM ACTIONS ──────────────────────────────── */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-t border-white/15 dark:border-white/10 px-4 sm:px-5 py-3 bg-background/80 backdrop-blur-md">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-bold text-foreground hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ArrowRight className="size-3.5 rtl:rotate-180" />
              <span>{st("prevStep")}</span>
            </button>

            <div className="flex items-center gap-1.5">
              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep((prev) => Math.min(4, prev + 1))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary/10 border border-primary/30 text-primary hover:bg-primary hover:text-white px-3.5 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>{st("nextStep")}</span>
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                </button>
              ) : null}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-bold shadow-xs hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>{isSubmitting ? st("saving") : st("save")}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Confirmation Dialog on Unsaved Changes */}
      <ConfirmDialog
        isOpen={showUnsavedDialog}
        type="unsaved"
        title={t("unsavedChangesTitle")}
        message={t("unsavedChangesMessage")}
        confirmLabel={t("discardChanges")}
        cancelLabel={t("continueEditing")}
        onConfirm={() => {
          setShowUnsavedDialog(false);
          onCancel();
        }}
        onCancel={() => setShowUnsavedDialog(false)}
        isDestructive
      />
    </>
  );
}
