"use client";

import {
  Banknote,
  Bus,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Edit2,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Ship,
  Train,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { RouteStopView, TransportRouteDetailView, TransportType } from "@/types/api/transport";
import { useSession } from "@/providers/session-provider";
import { ConfirmDialog } from "./unsaved-changes-dialog";

interface RouteInspectorPanelProps {
  route: TransportRouteDetailView;
  onClose: () => void;
  onFitRoute?: () => void;
  onSelectStop?: (stop: RouteStopView) => void;
  onEditRoute?: (route: TransportRouteDetailView) => void;
  onDeleteRoute?: (route: TransportRouteDetailView) => void;
  className?: string;
}

export function RouteInspectorPanel({
  route,
  onClose,
  onFitRoute,
  onSelectStop,
  onEditRoute,
  onDeleteRoute,
  className,
}: RouteInspectorPanelProps) {
  const t = useTranslations("map");
  const { user } = useSession();
  const isAuthorized = Boolean(
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role),
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const getTransportIcon = (type: TransportType) => {
    switch (type) {
      case "BUS":
        return <Bus className="size-4" />;
      case "TRAIN":
        return <Train className="size-4" />;
      case "FERRY":
        return <Ship className="size-4" />;
      case "MICROBUS":
      default:
        return <RouteIcon className="size-4" />;
    }
  };

  const getTransportBadgeText = (type: TransportType) => {
    switch (type) {
      case "BUS":
        return t("bus");
      case "TRAIN":
        return t("train");
      case "FERRY":
        return t("ferry");
      case "MICROBUS":
      default:
        return t("microbus");
    }
  };

  return (
    <div
      className={cn(
        "pointer-events-auto flex flex-col rounded-3xl border border-white/20 dark:border-white/10 bg-background/80 dark:bg-background/85 shadow-none backdrop-blur-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-start-4 w-full max-w-[calc(100vw-1.5rem)] sm:w-[380px] md:w-[410px] z-30 shrink-0",
        isExpanded
          ? "p-3.5 sm:p-5 gap-3.5 max-h-[min(70vh,560px)] sm:max-h-[calc(100dvh-9.5rem)] overflow-y-auto scrollbar-thin overscroll-contain"
          : "p-2.5 sm:p-5 gap-2 sm:gap-3.5 sm:max-h-[calc(100dvh-9.5rem)] sm:overflow-y-auto sm:scrollbar-thin sm:overscroll-contain",
        className,
      )}
    >
      {/* ── MOBILE COLLAPSED BAR (< sm) ── */}
      {!isExpanded && (
        <div className="flex sm:hidden items-center justify-between gap-2 w-full">
          {/* Summary Tap Area */}
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-2.5 min-w-0 text-start flex-1 cursor-pointer"
            aria-label={t("expandRoute")}
          >
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: route.color || "#2563eb" }}
            >
              {getTransportIcon(route.transportType)}
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="line-clamp-1 font-bold text-sm text-foreground font-heading">
                {route.name}
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                {route.fare !== null && route.fare !== undefined ? (
                  <span className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400 font-mono">
                    {route.fare} {route.currency}
                  </span>
                ) : route.durationMinutes ? (
                  <span className="font-semibold text-xs text-foreground">
                    {route.durationMinutes} {t("min")}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    {getTransportBadgeText(route.transportType)}
                  </span>
                )}
                <span className="size-1 rounded-full bg-muted-foreground/40" />
                <span className="text-xs text-muted-foreground font-medium">
                  {route.stops.length} {t("stopsCount")}
                </span>
              </div>
            </div>
          </button>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onFitRoute && (
              <button
                type="button"
                onClick={onFitRoute}
                className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-background/90 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("fitRoute")}
                aria-label={t("fitRoute")}
              >
                <Compass className="size-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-background/90 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
              title={t("expandRoute")}
              aria-label={t("expandRoute")}
            >
              <ChevronUp className="size-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/60 text-muted-foreground hover:bg-destructive/90 hover:text-white backdrop-blur-md shadow-none transition-colors cursor-pointer"
              title={t("close")}
              aria-label={t("close")}
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── EXPANDED / DESKTOP VIEW ── */}
      <div
        className={cn(
          "flex-col gap-3.5 w-full",
          isExpanded ? "flex" : "hidden sm:flex",
        )}
      >
        {/* Mobile Drag Handle to collapse */}
        <button
          type="button"
          onClick={() => setIsExpanded(false)}
          className="mx-auto h-1 w-12 -mt-1 mb-0.5 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/60 transition-colors sm:hidden cursor-pointer"
          aria-label={t("collapseRoute")}
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/15 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-xl text-white shadow-none"
              style={{ backgroundColor: route.color || "#2563eb" }}
            >
              {getTransportIcon(route.transportType)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  {getTransportBadgeText(route.transportType)}
                </span>
                <span className="size-1 rounded-full bg-muted-foreground/40" />
                <span className="text-[10px] font-medium text-muted-foreground">
                  {route.stops.length} {t("stopsCount")}
                </span>
              </div>
              <h3 className="line-clamp-1 font-bold font-heading text-sm text-foreground">
                {route.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onFitRoute && (
              <button
                type="button"
                onClick={onFitRoute}
                className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
                title={t("fitRoute")}
                aria-label={t("fitRoute")}
              >
                <Compass className="size-3.5" />
              </button>
            )}

            {/* Collapse on mobile */}
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="flex sm:hidden size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
              title={t("collapseRoute")}
              aria-label={t("collapseRoute")}
            >
              <ChevronDown className="size-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-full border border-white/15 dark:border-white/10 bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground backdrop-blur-md shadow-none transition-colors cursor-pointer"
              aria-label={t("close")}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Via / Corridor note */}
        {route.via && (
          <div className="rounded-xl border border-white/10 bg-background/40 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-md">
            <span className="font-semibold text-foreground/80">{t("via")}: </span>
            <span>{route.via}</span>
          </div>
        )}

        {/* Metric Badges */}
        <div className="grid grid-cols-3 gap-2">
          {route.durationMinutes && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-2 text-center backdrop-blur-md">
              <Clock className="size-3.5 text-primary mb-1" />
              <span className="font-bold text-xs text-foreground">
                {route.durationMinutes} {t("min")}
              </span>
              <span className="text-[10px] text-muted-foreground">{t("duration")}</span>
            </div>
          )}

          {route.distanceKm && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-2 text-center backdrop-blur-md">
              <Navigation className="size-3.5 text-primary mb-1" />
              <span className="font-bold text-xs text-foreground">
                {route.distanceKm} {t("km")}
              </span>
              <span className="text-[10px] text-muted-foreground">{t("distance")}</span>
            </div>
          )}

          {route.fare !== null && route.fare !== undefined && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 dark:border-white/10 bg-background/40 p-2 text-center backdrop-blur-md">
              <Banknote className="size-3.5 text-emerald-500 mb-1" />
              <span className="font-bold text-xs text-foreground">
                {route.fare} {route.currency}
              </span>
              <span className="text-[10px] text-muted-foreground">{t("fare")}</span>
            </div>
          )}
        </div>

        {/* Schedule Info */}
        {route.scheduleInfo && (
          <div className="flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary backdrop-blur-md">
            <Clock className="size-3.5 shrink-0" />
            <span className="line-clamp-2">{route.scheduleInfo}</span>
          </div>
        )}

        {/* Stops Timeline */}
        <div className="flex flex-col gap-2 pt-1">
          <h4 className="font-bold text-xs text-foreground flex items-center justify-between">
            <span>{t("routeStops")}</span>
            <span className="text-[10px] font-normal text-muted-foreground">
              {t("orderedStopsHint")}
            </span>
          </h4>

          <div className="relative flex flex-col gap-3 ps-4 before:absolute before:start-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-primary before:via-primary/50 before:to-primary">
            {route.stops.map((stop, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === route.stops.length - 1;

              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => {
                    onSelectStop?.(stop);
                    setIsExpanded(false);
                  }}
                  className="group relative flex items-start justify-between text-start cursor-pointer hover:opacity-80 transition-opacity"
                >
                  {/* Node Bullet */}
                  <span
                    className={cn(
                      "absolute -start-4 top-1 size-3 rounded-full border-2 border-background transition-transform group-hover:scale-125",
                      isFirst
                        ? "bg-emerald-500"
                        : isLast
                          ? "bg-primary"
                          : "bg-sky-500",
                    )}
                  />

                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono text-muted-foreground">
                        #{stop.sequence}
                      </span>
                      <span className="font-semibold text-xs text-foreground group-hover:text-primary transition-colors">
                        {stop.place.name}
                      </span>
                    </div>

                    {stop.notes && (
                      <span className="text-[10px] text-muted-foreground">{stop.notes}</span>
                    )}
                  </div>

                  <div className="flex flex-col items-end text-[10px] text-muted-foreground shrink-0 ps-2">
                    {stop.timeFromStartMinutes !== null && stop.timeFromStartMinutes > 0 && (
                      <span className="font-mono">+{stop.timeFromStartMinutes} {t("min")}</span>
                    )}
                    {stop.fareFromOrigin !== null && stop.fareFromOrigin > 0 && (
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        {stop.fareFromOrigin} {route.currency}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Route Button & Author Actions */}
        <div className="mt-1 flex flex-col gap-2 border-t border-white/15 dark:border-white/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 dark:border-white/10 bg-background/60 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-background/85 transition-all shadow-none backdrop-blur-xl cursor-pointer"
          >
            <span>{t("exitRoute")}</span>
          </button>

          {isAuthorized && (
            <div className="flex items-center gap-2 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => onEditRoute?.(route)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-white py-2 text-xs font-bold text-primary transition-all shadow-none cursor-pointer"
              >
                <Edit2 className="size-3.5" />
                <span>{t("editRoute")}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 hover:bg-destructive hover:text-white px-3 py-2 text-xs font-bold text-destructive transition-all shadow-none cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>{t("deleteRoute")}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        type="delete"
        title={t("deleteRoute")}
        message={t("deleteRouteConfirm")}
        confirmLabel={t("deleteRoute")}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onDeleteRoute?.(route);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
        isDestructive
      />
    </div>
  );
}
