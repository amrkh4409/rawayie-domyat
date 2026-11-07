"use client";

import { useGSAP } from "@gsap/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { cn } from "@/lib/utils";

import { NAV_EASE, dur, gsap } from "../navbar-motion";

interface MenuToggleProps {
  open: boolean;
  onToggle: () => void;
  controlsId: string;
  className?: string;
}

/** Two-line → X morph, driven by a GSAP timeline (reversible mid-flight). */
export function MenuToggle({ open, onToggle, controlsId, className }: MenuToggleProps) {
  const t = useTranslations("common");
  const root = useRef<HTMLButtonElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const rtl = root.current
        ? getComputedStyle(root.current).direction === "rtl"
        : false;
      gsap.set("[data-line='bottom']", {
        scaleX: 0.66,
        transformOrigin: rtl ? "left center" : "right center",
      });
      tl.current = gsap
        .timeline({ paused: true, defaults: { ease: NAV_EASE.inOut } })
        .to("[data-line='top']", { y: 3.5, duration: dur(0.18) }, 0)
        .to("[data-line='bottom']", { y: -3.5, scaleX: 1, duration: dur(0.18) }, 0)
        .set("[data-line='bottom']", { transformOrigin: "center center" })
        .to("[data-line='top']", { rotate: 45, duration: dur(0.28) }, ">-0.02")
        .to("[data-line='bottom']", { rotate: -45, duration: dur(0.28) }, "<");
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (!tl.current) return;
      if (open) tl.current.play();
      else tl.current.reverse();
    },
    { dependencies: [open], scope: root },
  );

  return (
    <button
      ref={root}
      type="button"
      onClick={onToggle}
      aria-label={open ? t("nav.closeMenu") : t("nav.menu")}
      aria-expanded={open}
      aria-controls={controlsId}
      className={cn(
        "relative grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-full bg-accent text-foreground transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden",
        className,
      )}
    >
      <span className="relative flex h-3 w-[18px] flex-col justify-between" aria-hidden>
        <span data-line="top" className="block h-[1.5px] w-[18px] rounded-full bg-current" />
        <span data-line="bottom" className="block h-[1.5px] w-[18px] rounded-full bg-current" />
      </span>
    </button>
  );
}
