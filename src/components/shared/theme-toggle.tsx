"use client";

import { MoonBoldIcon, SunFogBoldIcon } from "@solar-icons/react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

import { useTheme } from "@/providers/theme-provider";

const emptySubscribe = () => () => {};

/**
 * Single circular accent button that flips light↔dark (per the reference
 * design). Uses the in-house ThemeProvider — same useTheme contract as the
 * old next-themes version. Placeholder pre-mount keeps the exact footprint,
 * so there is no layout shift when the icon appears.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("common.theme");
  // SSR renders the placeholder; theme only resolves from localStorage on the
  // client, so rendering the real icon earlier would mismatch hydration.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <div
        aria-hidden
        className="bg-accent text-accent-foreground rounded-full w-[34px] h-[34px]"
      />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      onClick={() => {
        setTheme(isDark ? "light" : "dark");
      }}
      aria-label={isDark ? t("switchToLight") : t("switchToDark")}
      title={isDark ? t("switchToLight") : t("switchToDark")}
      className="bg-accent text-accent-foreground rounded-full text-sm font-semibold hover:opacity-90 transition-all duration-300 hover:scale-105 active:scale-95 w-[34px] h-[34px] inline-flex items-center justify-center"
    >
      {/* Solar v2 bakes the weight into the export name; size via width/height.
          Key forces a remount on theme flip so the entrance animation replays. */}
      {isDark ? (
        <SunFogBoldIcon
          key="dark"
          width={14}
          height={14}
          aria-hidden
          className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 motion-safe:spin-in-90 motion-safe:duration-300"
        />
      ) : (
        <MoonBoldIcon
          key="light"
          width={14}
          height={14}
          aria-hidden
          className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 motion-safe:-spin-in-90 motion-safe:duration-300"
        />
      )}
    </button>
  );
}
