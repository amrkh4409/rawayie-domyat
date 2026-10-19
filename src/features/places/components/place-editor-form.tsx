"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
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

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLangTab, setActiveLangTab] = useState<"ar" | "en">("ar");

  // Step 1: Location & Coordinates
  const [latitude, setLatitude] = useState(initialPlace?.latitude ?? 31.4165);
  const [longitude, setLongitude] = useState(initialPlace?.longitude ?? 31.8133);
  const [arAddress, setArAddress] = useState(initialPlace?.address || "");
  const [enAddress, setEnAddress] = useState("");

  // Step 2: Basic Info & Classification
  const [categoryId, setCategoryId] = useState(
    initialPlace?.category?.id || categories[0]?.id || "",
  );
  const [status, setStatus] = useState<PlaceStatus>(
    initialPlace?.status || "PUBLISHED",
  );
  const [isFeatured, setIsFeatured] = useState(initialPlace?.isFeatured || false);
  const [isVerified, setIsVerified] = useState(initialPlace?.isVerified || false);

  // Step 3: Bilingual Content
  const [arName, setArName] = useState(initialPlace?.name || "");
  const [arShortDesc, setArShortDesc] = useState(
    initialPlace?.shortDescription || "",
  );
  const [arDesc, setArDesc] = useState(initialPlace?.description || "");
  const [enName, setEnName] = useState("");
  const [enShortDesc, setEnShortDesc] = useState("");
  const [enDesc, setEnDesc] = useState("");

  // Step 4: Contact & Opening Hours
  const [phone, setPhone] = useState(initialPlace?.phone || "");
  const [email, setEmail] = useState(initialPlace?.email || "");
  const [website, setWebsite] = useState(initialPlace?.website || "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    initialPlace?.googleMapsUrl || "",
  );
  const [facebook, setFacebook] = useState(initialPlace?.facebook || "");
  const [instagram, setInstagram] = useState(initialPlace?.instagram || "");

  type DaySchedule = { open?: string; close?: string; closed?: boolean };

  const [openingHours, setOpeningHours] = useState<Record<string, DaySchedule>>(
    (initialPlace?.openingHours as Record<string, DaySchedule> | undefined) || {
      saturday: { open: "09:00", close: "22:00", closed: false },
      sunday: { open: "09:00", close: "22:00", closed: false },
      monday: { open: "09:00", close: "22:00", closed: false },
      tuesday: { open: "09:00", close: "22:00", closed: false },
      wednesday: { open: "09:00", close: "22:00", closed: false },
      thursday: { open: "09:00", close: "22:00", closed: false },
      friday: { open: "00:00", close: "23:59", closed: false },
    },
  );

  // Step 5: Media Gallery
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
    const isYt =
      newMediaUrl.includes("youtube.com") || newMediaUrl.includes("youtu.be");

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

  // ── Step Completion Analysis ──────────────────────────────────────────
  const stepStatus = useMemo(() => {
    // Step 1: Location
    const s1Complete = latitude !== 0 && longitude !== 0 && arAddress.trim() !== "";
    const s1Missing: string[] = [];
    if (!arAddress.trim()) s1Missing.push(t("arabicAddress"));

    // Step 2: Basic Info
    const s2Complete = Boolean(categoryId);
    const s2Missing: string[] = [];
    if (!categoryId) s2Missing.push(t("category"));

    // Step 3: Content (arName is strictly required)
    const s3HasRequired = arName.trim() !== "";
    const s3Complete = s3HasRequired && arShortDesc.trim() !== "" && arDesc.trim() !== "";
    const s3Missing: string[] = [];
    if (!arName.trim()) s3Missing.push(t("arabicName"));
    if (!arShortDesc.trim()) s3Missing.push(t("arabicShortDesc"));
    if (!arDesc.trim()) s3Missing.push(t("arabicDesc"));

    // Step 4: Contact & Hours
    const s4Complete =
      Boolean(phone.trim()) ||
      Boolean(email.trim()) ||
      Boolean(website.trim()) ||
      Boolean(googleMapsUrl.trim());
    const s4Missing: string[] = [];
    if (!s4Complete) s4Missing.push(t("phone"));

    // Step 5: Media
    const s5Complete = mediaList.length > 0;
    const s5Missing: string[] = [];
    if (!s5Complete) s5Missing.push(t("media"));

    // Overall completeness percentage
    let completedPoints = 0;
    const totalPoints = 5;
    if (s1Complete) completedPoints += 1;
    else if (latitude !== 0 && longitude !== 0) completedPoints += 0.5;

    if (s2Complete) completedPoints += 1;
    if (s3Complete) completedPoints += 1;
    else if (s3HasRequired) completedPoints += 0.5;

    if (s4Complete) completedPoints += 1;
    if (s5Complete) completedPoints += 1;

    const percent = Math.round((completedPoints / totalPoints) * 100);

    return {
      step1: { complete: s1Complete, missing: s1Missing, hasRequired: true },
      step2: { complete: s2Complete, missing: s2Missing, hasRequired: Boolean(categoryId) },
      step3: { complete: s3Complete, missing: s3Missing, hasRequired: s3HasRequired },
      step4: { complete: s4Complete, missing: s4Missing, hasRequired: true },
      step5: { complete: s5Complete, missing: s5Missing, hasRequired: true },
      percent,
    };
  }, [
    latitude,
    longitude,
    arAddress,
    categoryId,
    arName,
    arShortDesc,
    arDesc,
    phone,
    email,
    website,
    googleMapsUrl,
    mediaList.length,
    t,
  ]);

  const steps = [
    {
      id: 1,
      title: t("stepLocation"),
      icon: MapPin,
      status: stepStatus.step1,
    },
    {
      id: 2,
      title: t("stepBasic"),
      icon: Layers,
      status: stepStatus.step2,
    },
    {
      id: 3,
      title: t("stepContent"),
      icon: FileText,
      status: stepStatus.step3,
    },
    {
      id: 4,
      title: t("stepContact"),
      icon: Phone,
      status: stepStatus.step4,
    },
    {
      id: 5,
      title: t("stepMedia"),
      icon: Camera,
      status: stepStatus.step5,
    },
  ];

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!arName.trim()) {
      toast.error(`${t("arabicName")} *`);
      setCurrentStep(3);
      return;
    }

    if (!categoryId) {
      toast.error(`${t("category")} *`);
      setCurrentStep(2);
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
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save place";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={cn("mx-auto max-w-4xl space-y-6 sm:space-y-8 px-4 sm:px-6 lg:px-8 py-6 sm:py-8", className)}>
      {/* ── 1. HEADER & TOP ACTIONS ─────────────────────────────────── */}
      <FadeInUp duration={0.4}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/70 pb-5">
          <div className="space-y-1">
            <Link
              href="/studio/places"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors mb-1"
            >
              <ArrowRight className="size-3.5 rtl:rotate-0 rotate-180" />
              <span>{t("backToPlaces")}</span>
            </Link>
            <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              {initialPlace ? t("editPlace") : t("newPlace")}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t("subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:self-end">
            <Link
              href="/studio/places"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "rounded-xl text-xs font-bold h-9",
              })}
            >
              {t("cancel")}
            </Link>

            <Button
              type="button"
              onClick={() => handleSubmit()}
              disabled={isSubmitting}
              loading={isSubmitting}
              className="rounded-xl text-xs font-bold h-9 bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              <Check className="size-4" />
              <span>{t("save")}</span>
            </Button>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. VISUAL STEPPER NAVIGATION & COMPLETION SUMMARY ───────── */}
      <FadeInUp delay={0.05} duration={0.4}>
        <div className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs space-y-4">
          {/* Stepper Tabs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {steps.map((step) => {
              const StepIcon = step.icon;
              const isActive = currentStep === step.id;
              const isComplete = step.status.complete;
              const hasRequired = step.status.hasRequired;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-2xl p-2.5 sm:p-3 text-start transition-all cursor-pointer border",
                    isActive
                      ? "border-primary bg-primary/10 text-primary shadow-xs"
                      : "border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-xl font-bold text-xs transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : isComplete
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : hasRequired
                            ? "bg-muted text-muted-foreground"
                            : "bg-destructive/15 text-destructive",
                    )}
                  >
                    {isComplete ? (
                      <Check className="size-4" />
                    ) : (
                      <StepIcon className="size-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                        {step.id}
                      </span>
                      {isComplete ? (
                        <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                      ) : !hasRequired ? (
                        <span className="size-1.5 rounded-full bg-destructive shrink-0" />
                      ) : (
                        <span className="size-1.5 rounded-full bg-amber-500 shrink-0" />
                      )}
                    </div>
                    <p className="font-heading text-xs font-bold truncate leading-tight mt-0.5">
                      {step.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Completeness Bar & Missing Fields Chip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-foreground font-heading">
                {t("completeness")}:
              </span>
              <div className="flex items-center gap-2">
                <div className="w-24 sm:w-36 h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      stepStatus.percent >= 80
                        ? "bg-emerald-500"
                        : stepStatus.percent >= 50
                          ? "bg-amber-500"
                          : "bg-primary",
                    )}
                    style={{ width: `${stepStatus.percent}%` }}
                  />
                </div>
                <span className="font-mono font-bold text-xs text-foreground">
                  {stepStatus.percent}%
                </span>
              </div>
            </div>

            {/* Quick jump to missing fields if any */}
            <div className="flex flex-wrap items-center gap-1.5">
              {!stepStatus.step3.hasRequired && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="inline-flex items-center gap-1 rounded-lg bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive hover:bg-destructive/20 cursor-pointer"
                >
                  <AlertCircle className="size-3" />
                  <span>{t("arabicName")} *</span>
                </button>
              )}

              {!stepStatus.step1.complete && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 cursor-pointer"
                >
                  <span>+ {t("arabicAddress")}</span>
                </button>
              )}

              {!stepStatus.step4.complete && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <span>+ {t("contactInfo")}</span>
                </button>
              )}

              {!stepStatus.step5.complete && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <span>+ {t("media")}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 3. STEP CONTENT SECTIONS ─────────────────────────────────── */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── STEP 1: LOCATION ON MAP (Opens directly as requested) ── */}
        {currentStep === 1 && (
          <FadeInUp duration={0.35}>
            <section className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <div className="space-y-0.5">
                  <h2 className="font-heading text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                    <MapPin className="size-4 text-primary" />
                    <span>{t("stepLocation")}</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("pickOnMap")}
                  </p>
                </div>
              </div>

              {/* Leaflet / Mapbox Location Picker with Damietta Presets */}
              <PlaceLocationPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
              />

              {/* Coordinates & Street Address Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("latitude")}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("longitude")}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>{t("arabicAddress")}</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      (العنوان الفعلي أو أقرب معلم)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={arAddress}
                    onChange={(e) => setArAddress(e.target.value)}
                    placeholder="مثال: شارع النيل، بجوار حديقة الخالدين، رأس البر"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>
              </div>
            </section>
          </FadeInUp>
        )}

        {/* ── STEP 2: BASIC INFO & CLASSIFICATION ─────────────────────── */}
        {currentStep === 2 && (
          <FadeInUp duration={0.35}>
            <section className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-5 sm:p-7 shadow-xs space-y-5">
              <div className="border-b border-border/50 pb-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Layers className="size-4 text-primary" />
                  <span>{t("stepBasic")}</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("subtitle")}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category Select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("category")} *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("status")}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PlaceStatus)}
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 cursor-pointer"
                  >
                    <option value="PUBLISHED">{t("statusPublished")}</option>
                    <option value="DRAFT">{t("statusDraft")}</option>
                    <option value="ARCHIVED">{t("statusArchived")}</option>
                  </select>
                </div>
              </div>

              {/* Map Importance & Verified Options */}
              <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-2">
                    <Compass className="size-4 text-primary" />
                    <span>{t("mapVisibility")}</span>
                  </span>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={isVerified}
                      onChange={(e) => setIsVerified(e.target.checked)}
                      className="size-4 rounded-md border-border text-primary focus:ring-primary/20 cursor-pointer"
                    />
                    <span>{t("verified")}</span>
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {t("importance")}
                  </span>
                  <div className="grid grid-cols-2 gap-3 max-w-sm">
                    <button
                      type="button"
                      onClick={() => setIsFeatured(true)}
                      className={cn(
                        "flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer",
                        isFeatured
                          ? "border-primary bg-primary/15 text-primary shadow-xs"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          isFeatured ? "bg-primary animate-pulse" : "bg-muted-foreground/40",
                        )}
                      />
                      <span>{t("importanceImportant")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFeatured(false)}
                      className={cn(
                        "flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer",
                        !isFeatured
                          ? "border-primary bg-primary/15 text-primary shadow-xs"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          !isFeatured ? "bg-primary" : "bg-muted-foreground/40",
                        )}
                      />
                      <span>{t("importanceNormal")}</span>
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("mapVisibilityHint")}
                  </p>
                </div>
              </div>
            </section>
          </FadeInUp>
        )}

        {/* ── STEP 3: BILINGUAL CONTENT & DETAILS ─────────────────────── */}
        {currentStep === 3 && (
          <FadeInUp duration={0.35}>
            <section className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <div className="space-y-0.5">
                  <h2 className="font-heading text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span>{t("stepContent")}</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    أدخل الاسم والأوصاف بالعربية والإنجليزية
                  </p>
                </div>

                {/* Language Switcher */}
                <div className="flex rounded-xl bg-muted p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveLangTab("ar")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg transition-colors cursor-pointer",
                      activeLangTab === "ar"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    العربية (AR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLangTab("en")}
                    className={cn(
                      "px-3 py-1.5 rounded-lg transition-colors cursor-pointer",
                      activeLangTab === "en"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    English (EN)
                  </button>
                </div>
              </div>

              {activeLangTab === "ar" ? (
                <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-foreground">
                      {t("arabicName")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={arName}
                      onChange={(e) => setArName(e.target.value)}
                      placeholder="مثال: فنار رأس البر، جامع البحر، بحيرة المنزلة"
                      className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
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
                      placeholder="نبذة سريعة تظهر على الخريطة وبطاقات الاستكشاف"
                      className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-foreground">
                      {t("arabicDesc")}
                    </label>
                    <textarea
                      rows={5}
                      value={arDesc}
                      onChange={(e) => setArDesc(e.target.value)}
                      placeholder="سرد تاريخي وتفاصيل شاملة للمكان وأوقات الزيارة المناسبة..."
                      className="w-full rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-foreground">
                      {t("englishName")}
                    </label>
                    <input
                      type="text"
                      value={enName}
                      onChange={(e) => setEnName(e.target.value)}
                      placeholder="e.g. Ras El Bar Lighthouse, Al-Bahr Mosque"
                      className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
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
                      placeholder="Short summary for map cards and previews"
                      className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-foreground">
                      {t("englishDesc")}
                    </label>
                    <textarea
                      rows={5}
                      value={enDesc}
                      onChange={(e) => setEnDesc(e.target.value)}
                      placeholder="Detailed historical background and visitor highlights..."
                      className="w-full rounded-xl border border-border/80 bg-background p-3 text-xs text-foreground leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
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
                      placeholder="e.g. Nile Corniche, Ras El Bar"
                      className="h-10 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    />
                  </div>
                </div>
              )}
            </section>
          </FadeInUp>
        )}

        {/* ── STEP 4: CONTACT INFO & OPENING HOURS ─────────────────────── */}
        {currentStep === 4 && (
          <FadeInUp duration={0.35}>
            <section className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-5 sm:p-7 shadow-xs space-y-6">
              <div className="border-b border-border/50 pb-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Phone className="size-4 text-primary" />
                  <span>{t("stepContact")}</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  بيانات التواصل والروابط الخارجية وساعات العمل الأسبوعية
                </p>
              </div>

              {/* Contact Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Phone className="size-3 text-primary" />
                    <span>{t("phone")}</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="057xxxxxxx"
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Mail className="size-3 text-primary" />
                    <span>{t("email")}</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="info@example.com"
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Globe className="size-3 text-primary" />
                    <span>{t("website")}</span>
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Navigation className="size-3 text-primary" />
                    <span>{t("googleMapsUrl")}</span>
                  </label>
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("facebook")}
                  </label>
                  <input
                    type="url"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="https://facebook.com/..."
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("instagram")}
                  </label>
                  <input
                    type="url"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="https://instagram.com/..."
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>
              </div>

              {/* Weekly Opening Hours */}
              <div className="space-y-3 pt-3 border-t border-border/50">
                <span className="font-heading text-sm font-bold text-foreground flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <span>{t("openingHours")}</span>
                </span>

                <div className="space-y-2">
                  {DAYS.map((day) => {
                    const sched = openingHours[day] || {
                      open: "09:00",
                      close: "22:00",
                      closed: false,
                    };
                    return (
                      <div
                        key={day}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 px-3.5 py-2.5"
                      >
                        <span className="w-24 text-xs font-bold text-foreground capitalize">
                          {day}
                        </span>

                        <div className="flex items-center gap-3">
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
                              className="size-3.5 rounded-sm border-border text-destructive focus:ring-destructive/20 cursor-pointer"
                            />
                            <span>{t("closed")}</span>
                          </label>

                          {!sched.closed && (
                            <div className="flex items-center gap-2 text-xs font-mono">
                              <input
                                type="time"
                                value={sched.open || "09:00"}
                                onChange={(e) => {
                                  setOpeningHours((prev) => ({
                                    ...prev,
                                    [day]: { ...sched, open: e.target.value },
                                  }));
                                }}
                                className="h-8 rounded-lg border border-border/80 bg-background px-2 text-xs text-foreground"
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
                                className="h-8 rounded-lg border border-border/80 bg-background px-2 text-xs text-foreground"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </FadeInUp>
        )}

        {/* ── STEP 5: MEDIA GALLERY ───────────────────────────────────── */}
        {currentStep === 5 && (
          <FadeInUp duration={0.35}>
            <section className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card p-5 sm:p-7 shadow-xs space-y-6">
              <div className="border-b border-border/50 pb-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Camera className="size-4 text-primary" />
                  <span>{t("stepMedia")}</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  أضف صور المكان أو روابط فيديو يوتيوب لإبراز المعلم
                </p>
              </div>

              {/* Add Media Bar */}
              <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border/70 bg-muted/20 p-4">
                <div className="flex-1 min-w-[220px] flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("mediaUrl")}
                  </label>
                  <input
                    type="url"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="https://... (رابط صورة أو يوتيوب)"
                    dir="ltr"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <div className="w-28 flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("mediaType")}
                  </label>
                  <select
                    value={newMediaType}
                    onChange={(e) => setNewMediaType(e.target.value as "IMAGE" | "VIDEO")}
                    className="h-10 rounded-xl border border-border/80 bg-background px-2 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 cursor-pointer"
                  >
                    <option value="IMAGE">{t("image")}</option>
                    <option value="VIDEO">{t("video")}</option>
                  </select>
                </div>

                <div className="flex-1 min-w-[160px] flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground">
                    {t("mediaTitle")}
                  </label>
                  <input
                    type="text"
                    value={newMediaTitle}
                    onChange={(e) => setNewMediaTitle(e.target.value)}
                    placeholder="عنوان توضيحي (اختياري)"
                    className="h-10 rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleAddMedia}
                  className="h-10 rounded-xl px-4 text-xs font-bold gap-1.5 bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  <Plus className="size-4" />
                  <span>{t("addMedia")}</span>
                </Button>
              </div>

              {/* Media Items Grid */}
              {mediaList.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {mediaList.map((m, i) => (
                    <div
                      key={i}
                      className="group relative aspect-video rounded-2xl border border-border/70 bg-card p-2 flex flex-col justify-between overflow-hidden shadow-2xs hover:border-primary/40 transition-all"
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
                          className="rounded-lg bg-destructive/10 p-1 text-destructive hover:bg-destructive/20 cursor-pointer transition-colors"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>

                      <span
                        className="line-clamp-2 text-[10px] text-muted-foreground truncate"
                        dir="ltr"
                      >
                        {m.url}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 p-8 text-center text-xs text-muted-foreground">
                  <Camera className="size-8 opacity-40 text-muted-foreground" />
                  <p>لا توجد صور أو وسائط مضافة بعد.</p>
                  <p className="text-[11px] opacity-75">
                    يمكنك إضافة الصور الآن أو إكمالها في أي وقت لاحقاً.
                  </p>
                </div>
              )}
            </section>
          </FadeInUp>
        )}

        {/* ── 4. BOTTOM STEP NAVIGATION & SAVE BAR ────────────────────── */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-border/60">
          <div>
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="rounded-xl h-10 px-4 text-xs font-bold gap-1.5"
              >
                <ArrowRight className="size-4 rtl:rotate-0 rotate-180" />
                <span>{t("prevStep")}</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {currentStep < 5 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setCurrentStep((prev) => prev + 1)}
                className="rounded-xl h-10 px-5 text-xs font-bold gap-1.5 bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
              >
                <span>{t("nextStep")}</span>
                <ArrowLeft className="size-4 rtl:rotate-0 rotate-180" />
              </Button>
            ) : null}

            <Button
              type="submit"
              disabled={isSubmitting}
              loading={isSubmitting}
              className={cn(
                "rounded-xl h-10 px-6 text-xs font-bold gap-1.5",
                currentStep === 5
                  ? "bg-primary text-primary-foreground shadow-md hover:bg-primary/90"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs",
              )}
            >
              <Check className="size-4" />
              <span>{t("save")}</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
