"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Flag,
  Loader2,
  MapPin,
  Pencil,
  Play,
  Plus,
  Route as RouteIcon,
  Ship,
  Train,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { createPlace } from "@/lib/api/places";
import { fetchMultiStopMapboxRoute } from "../services/mapbox-directions";
import { ConfirmDialog } from "./unsaved-changes-dialog";
import type { PlaceFlatView } from "@/types/api/place";
import type {
  CreateTransportRouteBody,
  RouteStopInput,
  TransportRouteDetailView,
  TransportType,
} from "@/types/api/transport";

export interface DrawnStop {
  tempId: string;
  placeId?: string;
  name: string;
  nameAr?: string;
  nameEn?: string;
  longitude: number;
  latitude: number;
  stopType: "ORIGIN" | "REGULAR" | "DESTINATION" | "TRANSFER";
  timeFromStartMinutes?: number;
  fareFromOrigin?: number;
  notes?: string;
}

interface MapTransportDrawerPanelProps {
  stops: DrawnStop[];
  existingRoute?: TransportRouteDetailView | null;
  availablePlaces: PlaceFlatView[];
  onReorderStops: (newStops: DrawnStop[]) => void;
  onRemoveStop: (index: number) => void;
  onAddExistingPlaceAsStop: (place: PlaceFlatView) => void;
  onUpdateStop?: (index: number, updatedStop: Partial<DrawnStop>) => void;
  onSelectPlacePreview?: (place: PlaceFlatView) => void;
  onSave: (body: CreateTransportRouteBody) => Promise<void>;
  onCancel: () => void;
  className?: string;
}

const COLOR_PRESETS = [
  "#2563eb", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#ef4444", // Red
];

export function MapTransportDrawerPanel({
  stops,
  existingRoute,
  availablePlaces,
  onReorderStops,
  onRemoveStop,
  onAddExistingPlaceAsStop,
  onUpdateStop,
  onSelectPlacePreview,
  onSave,
  onCancel,
  className,
}: MapTransportDrawerPanelProps) {
  const t = useTranslations("map");
  const isEditing = Boolean(existingRoute);

  // Steps: "stops" (Phase 1) or "info" (Phase 2)
  const [step, setStep] = useState<"stops" | "info">("stops");
  const [expandedStopId, setExpandedStopId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  const handleUpdateStopData = (index: number, updates: Partial<DrawnStop>) => {
    const updated = stops.map((s, idx) => {
      if (idx !== index) return s;
      const merged = { ...s, ...updates };
      if (updates.nameAr !== undefined || updates.nameEn !== undefined) {
        merged.name = updates.nameAr?.trim() || updates.nameEn?.trim() || merged.name;
      }
      return merged;
    });
    onReorderStops(updated);
    if (onUpdateStop) {
      onUpdateStop(index, updates);
    }
  };

  // Line Information Form
  const [transportType, setTransportType] = useState<TransportType>(
    existingRoute?.transportType || "MICROBUS",
  );
  const [color, setColor] = useState(existingRoute?.color || "#2563eb");
  const [fare, setFare] = useState<number | undefined>(existingRoute?.fare || undefined);
  const [durationMinutes, setDurationMinutes] = useState<number | undefined>(
    existingRoute?.durationMinutes || undefined,
  );
  const [distanceKm, setDistanceKm] = useState<number | undefined>(
    existingRoute?.distanceKm || undefined,
  );

  // Arabic
  const [arName, setArName] = useState(existingRoute?.name || "");
  const [arDesc, setArDesc] = useState(existingRoute?.description || "");
  const [arVia, setArVia] = useState(existingRoute?.via || "");
  const [arSchedule, setArSchedule] = useState(existingRoute?.scheduleInfo || "");

  // English
  const [enName, setEnName] = useState("");
  const [enDesc, setEnDesc] = useState("");
  const [enVia, setEnVia] = useState("");
  const [enSchedule, setEnSchedule] = useState("");

  // Place Picker State
  const [selectedPlaceIdToAdd, setSelectedPlaceIdToAdd] = useState("");

  const isDirty = Boolean(
    arName.trim() ||
      enName.trim() ||
      stops.length > 0 ||
      fare !== undefined ||
      arVia.trim(),
  );

  const handleAttemptClose = () => {
    if (isDirty) {
      setShowUnsavedDialog(true);
    } else {
      onCancel();
    }
  };

  const handleMoveStop = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= stops.length) return;

    const newStops = [...stops];
    const temp = newStops[index];
    newStops[index] = newStops[targetIndex];
    newStops[targetIndex] = temp;

    // Update stop types automatically for first & last
    newStops.forEach((s, idx) => {
      if (idx === 0) s.stopType = "ORIGIN";
      else if (idx === newStops.length - 1) s.stopType = "DESTINATION";
      else s.stopType = "REGULAR";
    });

    onReorderStops(newStops);
  };

  const handleSelectPlaceChange = (placeId: string) => {
    setSelectedPlaceIdToAdd(placeId);
    if (placeId) {
      const found = availablePlaces.find((p) => p.id === placeId);
      if (found) {
        onSelectPlacePreview?.(found);
      }
    }
  };

  const handleAddSelectedPlace = () => {
    if (!selectedPlaceIdToAdd) return;
    const found = availablePlaces.find((p) => p.id === selectedPlaceIdToAdd);
    if (found) {
      onAddExistingPlaceAsStop(found);
      onSelectPlacePreview?.(found);
      setSelectedPlaceIdToAdd("");
    }
  };

  const handleProceedToDetails = async () => {
    if (stops.length < 2) {
      toast.error(t("minStopsRequired"));
      return;
    }
    setStep("info");
    if (!distanceKm || !durationMinutes) {
      const streetRoute = await fetchMultiStopMapboxRoute(stops);
      if (streetRoute) {
        if (!distanceKm) setDistanceKm(streetRoute.distanceKm);
        if (!durationMinutes) setDurationMinutes(streetRoute.durationMinutes);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!arName.trim()) {
      toast.error(t("routeName") + " مطلوب");
      return;
    }

    if (stops.length < 2) {
      toast.error(t("minStopsRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      const transportCatId =
        availablePlaces.find((p) => p.category?.slug === "transportation")?.category?.id ||
        availablePlaces[0]?.category?.id;

      // 1. Ensure every stop has a valid placeId in Place table
      for (let i = 0; i < stops.length; i++) {
        const stop = stops[i];
        if (!stop.placeId) {
          try {
            const finalNameAr = stop.nameAr?.trim() || stop.name || `محطة توقف ${i + 1}`;
            const finalNameEn = stop.nameEn?.trim() || `Transit Stop ${i + 1}`;
            const created = await createPlace({
              status: "PUBLISHED",
              categoryId: transportCatId || "",
              latitude: stop.latitude,
              longitude: stop.longitude,
              translations: [
                {
                  locale: "AR",
                  name: finalNameAr,
                },
                {
                  locale: "EN",
                  name: finalNameEn,
                },
              ],
            });
            stop.placeId = created.id;
          } catch (err: unknown) {
            console.error("Failed to auto-create place for stop:", err);
            throw new Error(
              `تعذر حفظ المحطة "${stop.name}" كمعلم على الخريطة. يرجى التأكد من البيانات.`,
            );
          }
        }
      }

      const originPlaceId = stops[0].placeId!;
      const destinationPlaceId = stops[stops.length - 1].placeId!;

      // 2. Build ordered stops payload
      const stopsPayload: RouteStopInput[] = stops.map((s, idx) => ({
        placeId: s.placeId!,
        sequence: idx + 1,
        stopType: idx === 0 ? "ORIGIN" : idx === stops.length - 1 ? "DESTINATION" : "REGULAR",
        timeFromStartMinutes: s.timeFromStartMinutes,
        fareFromOrigin: s.fareFromOrigin,
        notes: s.notes,
      }));

      // 3. Calculate street-following road geometry
      let routeGeometry: { type: "LineString"; coordinates: [number, number][] } = {
        type: "LineString",
        coordinates: stops.map((s) => [s.longitude, s.latitude]),
      };

      let computedDistance = distanceKm;
      let computedDuration = durationMinutes;

      const streetRoute = await fetchMultiStopMapboxRoute(stops);
      if (streetRoute) {
        routeGeometry = streetRoute.geometry as { type: "LineString"; coordinates: [number, number][] };
        if (!computedDistance) computedDistance = streetRoute.distanceKm;
        if (!computedDuration) computedDuration = streetRoute.durationMinutes;
      }

      const payload: CreateTransportRouteBody = {
        transportType,
        color,
        originPlaceId,
        destinationPlaceId,
        distanceKm: computedDistance,
        durationMinutes: computedDuration,
        fare,
        currency: "EGP",
        geometry: routeGeometry,
        translations: [
          {
            locale: "AR",
            name: arName.trim(),
            description: arDesc.trim() || undefined,
            via: arVia.trim() || undefined,
            scheduleInfo: arSchedule.trim() || undefined,
          },
          ...(enName.trim()
            ? [
                {
                  locale: "EN" as const,
                  name: enName.trim(),
                  description: enDesc.trim() || undefined,
                  via: enVia.trim() || undefined,
                  scheduleInfo: enSchedule.trim() || undefined,
                },
              ]
            : []),
        ],
        stops: stopsPayload,
      };

      await onSave(payload);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save transport route");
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
            <div className="flex size-8 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
              <RouteIcon className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="font-bold font-heading text-sm text-foreground">
                {isEditing ? t("editRoute") : t("addTransportLine")}
              </h3>
              <span className="text-[11px] text-muted-foreground">
                {step === "stops" ? t("selectTransportStops") : t("lineDetails")}
              </span>
            </div>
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

        {/* Phase Navigation Tabs */}
        <div className="shrink-0 px-4 sm:px-5 pt-3">
          <div className="flex rounded-xl bg-background/60 p-0.5 border border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => setStep("stops")}
              className={cn(
                "flex-1 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5",
                step === "stops"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>1. {t("routeStops")}</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
                {stops.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStep("info")}
              disabled={stops.length < 2}
              className={cn(
                "flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5",
                step === "info"
                  ? "bg-primary text-white"
                  : stops.length >= 2
                    ? "text-muted-foreground hover:text-foreground cursor-pointer"
                    : "text-muted-foreground opacity-40 cursor-not-allowed",
              )}
            >
              <span>2. {t("lineDetails")}</span>
            </button>
          </div>
        </div>

        {/* STEP 1: STOP MANAGEMENT */}
        {step === "stops" && (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain px-4 sm:px-5 py-3 flex flex-col gap-3">
            {/* Quick Add Existing Place */}
            <div className="flex items-center gap-1.5">
              <select
                value={selectedPlaceIdToAdd}
                onChange={(e) => handleSelectPlaceChange(e.target.value)}
                className="h-8 flex-1 rounded-xl border border-white/20 dark:border-white/10 bg-background/60 px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20 backdrop-blur-md"
              >
                <option value="">{t("choosePlaceAsStopPlaceholder")}</option>
                {availablePlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddSelectedPlace}
                disabled={!selectedPlaceIdToAdd}
                className="h-8 px-2.5 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            {/* Stops List */}
            <div className="flex flex-col gap-2">
              {stops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === stops.length - 1;
                const isExpanded = expandedStopId === stop.tempId;
                const isLinked = Boolean(stop.placeId);

                return (
                  <div
                    key={stop.tempId}
                    className={cn(
                      "flex flex-col rounded-2xl border border-white/15 dark:border-white/10 bg-background/50 backdrop-blur-md transition-all overflow-hidden",
                      isExpanded && "ring-1 ring-primary/40 bg-background/70 shadow-sm",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Badge (Start, End, or Stop Number) */}
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-none",
                            isFirst
                              ? "bg-emerald-600"
                              : isLast
                                ? "bg-rose-600"
                                : "bg-blue-600",
                          )}
                        >
                          {isFirst ? <Play className="size-3 fill-current" /> : isLast ? <Flag className="size-3 fill-current" /> : idx + 1}
                        </span>

                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-xs text-foreground truncate">
                              {stop.name}
                            </span>
                            {isLinked && (
                              <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-blue-500/10 dark:bg-blue-500/20 border border-blue-500/20 dark:border-blue-400/30 px-1.5 py-0.2 text-[9px] font-bold text-blue-600 dark:text-blue-400">
                                🔒 {t("linkedPlaceBadge")}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground truncate">
                            {isFirst
                              ? `🟢 ${t("startPoint")}`
                              : isLast
                                ? `🔴 ${t("endPoint")}`
                                : `🔵 ${t("intermediateStop")} #${idx + 1}`}
                          </span>
                        </div>
                      </div>

                      {/* Actions: Edit, Move Up/Down, Remove */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedStopId(isExpanded ? null : stop.tempId)}
                          title={t("editStop")}
                          aria-label={t("editStop")}
                          className={cn(
                            "rounded-lg p-1.5 transition-colors cursor-pointer",
                            isExpanded
                              ? "bg-primary text-white"
                              : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                          )}
                        >
                          <Pencil className="size-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isFirst}
                          onClick={() => handleMoveStop(idx, "up")}
                          title={t("moveUp")}
                          aria-label={t("moveUp")}
                          className="rounded-lg p-1 text-muted-foreground hover:bg-background/80 hover:text-foreground disabled:opacity-20 cursor-pointer"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isLast}
                          onClick={() => handleMoveStop(idx, "down")}
                          title={t("moveDown")}
                          aria-label={t("moveDown")}
                          className="rounded-lg p-1 text-muted-foreground hover:bg-background/80 hover:text-foreground disabled:opacity-20 cursor-pointer"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (expandedStopId === stop.tempId) {
                              setExpandedStopId(null);
                            }
                            onRemoveStop(idx);
                          }}
                          title={t("removeStop")}
                          aria-label={t("removeStop")}
                          className="rounded-lg p-1 text-destructive/80 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Stop Details Editor */}
                    {isExpanded && (
                      <div className="border-t border-white/10 p-3 pt-2.5 flex flex-col gap-2.5 bg-background/40 animate-in fade-in slide-in-from-top-1 duration-200">
                        {isLinked && (
                          <div className="flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-blue-500/10 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                            <span>🔒</span>
                            <span>{t("linkedPlaceNameLocked")}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {/* Arabic Name */}
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] font-bold text-foreground flex items-center justify-between">
                              <span>{t("stopNameAr")}</span>
                              {isLinked && (
                                <span className="text-[10px] text-muted-foreground font-normal">🔒 {t("linkedPlaceBadge")}</span>
                              )}
                            </label>
                            <input
                              type="text"
                              dir="rtl"
                              disabled={isLinked}
                              value={stop.nameAr ?? stop.name ?? ""}
                              onChange={(e) =>
                                handleUpdateStopData(idx, {
                                  nameAr: e.target.value,
                                  name: e.target.value.trim() || stop.nameEn || stop.name,
                                })
                              }
                              placeholder={t("stopNameArPlaceholder")}
                              className={cn(
                                "h-8 rounded-xl border border-white/20 bg-background/80 px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary/20",
                                isLinked && "opacity-60 cursor-not-allowed bg-muted/40",
                              )}
                            />
                          </div>

                          {/* English Name */}
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] font-bold text-foreground flex items-center justify-between">
                              <span>{t("stopNameEn")}</span>
                              {isLinked && (
                                <span className="text-[10px] text-muted-foreground font-normal">🔒 {t("linkedPlaceBadge")}</span>
                              )}
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              disabled={isLinked}
                              value={stop.nameEn ?? ""}
                              onChange={(e) =>
                                handleUpdateStopData(idx, {
                                  nameEn: e.target.value,
                                  name: stop.nameAr?.trim() || e.target.value.trim() || stop.name,
                                })
                              }
                              placeholder={t("stopNameEnPlaceholder")}
                              className={cn(
                                "h-8 rounded-xl border border-white/20 bg-background/80 px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary/20",
                                isLinked && "opacity-60 cursor-not-allowed bg-muted/40",
                              )}
                            />
                          </div>
                        </div>

                        {/* Notes */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-bold text-foreground">
                            {t("stopNotes")}
                          </label>
                          <input
                            type="text"
                            value={stop.notes ?? ""}
                            onChange={(e) =>
                              handleUpdateStopData(idx, { notes: e.target.value })
                            }
                            placeholder={t("stopNotesPlaceholder")}
                            className="h-8 rounded-xl border border-white/20 bg-background/80 px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-primary/20"
                          />
                        </div>

                        {/* Done Button */}
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => setExpandedStopId(null)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
                          >
                            <Check className="size-3.5" />
                            <span>{t("done")}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {stops.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 p-6 text-center text-muted-foreground">
                  <RouteIcon className="size-7 text-muted-foreground/40 mb-1" />
                  <p className="text-xs font-bold">{t("selectTransportStops")}</p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Continue to Details Button */}
          <div className="shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 py-3 border-t border-white/15 dark:border-white/10 bg-background/80 dark:bg-background/90 backdrop-blur-md">
              <button
                type="button"
                onClick={handleAttemptClose}
                className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {t("close")}
              </button>

              <button
                type="button"
                disabled={stops.length < 2}
                onClick={handleProceedToDetails}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold shadow-none transition-all cursor-pointer",
                  stops.length >= 2
                    ? "bg-primary text-white hover:bg-primary/90"
                    : "bg-muted text-muted-foreground opacity-40 cursor-not-allowed",
                )}
              >
                <span>{t("continueToDetails")}</span>
                <ChevronRight className="size-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: LINE INFORMATION FORM */}
        {step === "info" && (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain px-4 sm:px-5 py-3 flex flex-col gap-3.5">
            {/* Transport Type & Color */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-foreground">
                  {t("transportType")}
                </label>
                <select
                  value={transportType}
                  onChange={(e) => setTransportType(e.target.value as TransportType)}
                  className="h-9 rounded-xl border border-white/20 bg-background/60 px-2.5 text-xs font-bold text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="MICROBUS">{t("microbus")}</option>
                  <option value="BUS">{t("bus")}</option>
                  <option value="TRAIN">{t("train")}</option>
                  <option value="FERRY">{t("ferry")}</option>
                  <option value="TAXI">تاكسي</option>
                  <option value="OTHER">أخرى</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-foreground">
                  {t("routeColor")}
                </label>
                <div className="flex items-center gap-1.5 pt-1 overflow-x-auto scrollbar-none">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        "size-6 rounded-full border-2 transition-transform cursor-pointer",
                        color === c ? "border-white scale-110" : "border-transparent opacity-70",
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Bilingual Content */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-background/40 p-3 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-bold text-foreground">
                  {t("lineDetails")}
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
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {t("routeName")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={arName}
                      onChange={(e) => setArName(e.target.value)}
                      placeholder="مثال: خط دمياط - رأس البر (أتوبيس)"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {t("via")}
                    </label>
                    <input
                      type="text"
                      value={arVia}
                      onChange={(e) => setArVia(e.target.value)}
                      placeholder="مثال: طريق رأس البر السريع ومحور القناة"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      مواعيد وتكرار الرحلات
                    </label>
                    <input
                      type="text"
                      value={arSchedule}
                      onChange={(e) => setArSchedule(e.target.value)}
                      placeholder="مثال: كل 15 دقيقة، من 06:00 إلى 23:00"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {t("routeName")} (EN)
                    </label>
                    <input
                      type="text"
                      value={enName}
                      onChange={(e) => setEnName(e.target.value)}
                      placeholder="e.g. Damietta - Ras El Bar Express Bus"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      {t("via")} (EN)
                    </label>
                    <input
                      type="text"
                      value={enVia}
                      onChange={(e) => setEnVia(e.target.value)}
                      placeholder="e.g. Via Ras El Bar Highway"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-bold text-foreground">
                      Schedule Info (EN)
                    </label>
                    <input
                      type="text"
                      value={enSchedule}
                      onChange={(e) => setEnSchedule(e.target.value)}
                      placeholder="e.g. Every 15 minutes, 6 AM - 11 PM"
                      className="h-8.5 w-full rounded-xl border border-white/20 bg-background/60 px-3 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Metrics: Fare, Duration, Distance */}
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {t("fare")} (EGP)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={fare ?? ""}
                  onChange={(e) => setFare(parseFloat(e.target.value) || undefined)}
                  placeholder="10"
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2 font-mono text-xs text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {t("min")}
                </label>
                <input
                  type="number"
                  value={durationMinutes ?? ""}
                  onChange={(e) => setDurationMinutes(parseInt(e.target.value) || undefined)}
                  placeholder="25"
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2 font-mono text-xs text-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-muted-foreground">
                  {t("km")}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={distanceKm ?? ""}
                  onChange={(e) => setDistanceKm(parseFloat(e.target.value) || undefined)}
                  placeholder="15.5"
                  className="h-8 rounded-xl border border-white/15 bg-background/60 px-2 font-mono text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-white/15 dark:border-white/10 bg-background/80 dark:bg-background/90 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setStep("stops")}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ChevronLeft className="size-3.5 rtl:rotate-180" />
                <span>{t("routeStops")}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAttemptClose}
                  className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {t("close")}
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-1.5 text-xs font-bold text-white hover:bg-primary/90 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>{t("locating") || "..."}</span>
                    </>
                  ) : (
                    <>
                      <Check className="size-3.5" />
                      <span>{isEditing ? t("editRoute") : t("save")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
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
