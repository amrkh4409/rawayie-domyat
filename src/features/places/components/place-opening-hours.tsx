"use client";

import { useMemo } from "react";
import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

interface DaySchedule {
  open?: string;
  close?: string;
  closed?: boolean;
}

interface PlaceOpeningHoursProps {
  openingHours?: Record<string, DaySchedule> | null;
  className?: string;
}

const DAYS_OF_WEEK = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export function PlaceOpeningHours({
  openingHours,
  className,
}: PlaceOpeningHoursProps) {
  const t = useTranslations("places");

  const todayKey = useMemo(() => {
    const dayIndex = new Date().getDay();
    return DAYS_OF_WEEK[dayIndex];
  }, []);

  const openStatus = useMemo(() => {
    if (!openingHours || Object.keys(openingHours).length === 0) {
      return null;
    }

    const todaySched = openingHours[todayKey];
    if (!todaySched || todaySched.closed) {
      return { isOpen: false, text: t("closedNow") };
    }

    if (
      todaySched.open === "00:00" &&
      (todaySched.close === "23:59" || todaySched.close === "24:00")
    ) {
      return { isOpen: true, text: t("alwaysOpen") };
    }

    if (todaySched.open && todaySched.close) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const [openH, openM] = todaySched.open.split(":").map(Number);
      const [closeH, closeM] = todaySched.close.split(":").map(Number);
      const openMinutes = openH * 60 + (openM || 0);
      const closeMinutes = closeH * 60 + (closeM || 0);

      const isOpen = currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
      return {
        isOpen,
        text: isOpen ? t("openNow") : t("closedNow"),
      };
    }

    return null;
  }, [openingHours, todayKey, t]);

  if (!openingHours || Object.keys(openingHours).length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-6 shadow-xs transition-all",
        className,
      )}
    >
      {/* Header with status badge */}
      <div className="flex items-center justify-between border-b border-border/50 pb-4">
        <div className="flex items-center gap-2.5 text-foreground font-bold font-heading text-base">
          <Clock className="size-4.5 text-primary" aria-hidden />
          <span>{t("hours")}</span>
        </div>

        {openStatus && (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-2xs",
              openStatus.isOpen
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "bg-destructive/15 text-destructive",
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                openStatus.isOpen ? "bg-emerald-500 animate-pulse" : "bg-destructive",
              )}
            />
            <span>{openStatus.text}</span>
          </span>
        )}
      </div>

      {/* Days Table */}
      <div className="flex flex-col gap-1.5 text-xs">
        {DAYS_OF_WEEK.map((day) => {
          const sched = openingHours[day];
          const isToday = day === todayKey;

          let displayTime = t("closedToday");
          if (sched && !sched.closed) {
            if (
              sched.open === "00:00" &&
              (sched.close === "23:59" || sched.close === "24:00")
            ) {
              displayTime = t("alwaysOpen");
            } else if (sched.open && sched.close) {
              displayTime = `${sched.open} - ${sched.close}`;
            }
          }

          return (
            <div
              key={day}
              className={cn(
                "flex items-center justify-between py-2 px-3 rounded-2xl transition-colors",
                isToday
                  ? "bg-primary/10 font-bold text-foreground ring-1 ring-primary/20"
                  : "text-muted-foreground hover:bg-muted/40",
              )}
            >
              <div className="flex items-center gap-2">
                {isToday && (
                  <span className="size-1.5 rounded-full bg-primary" />
                )}
                <span>{t(`days.${day}`)}</span>
              </div>
              <span dir="ltr" className={isToday ? "font-bold text-primary" : undefined}>
                {displayTime}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
