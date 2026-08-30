"use client";

import React, { useEffect, useRef } from "react";
import { ShieldAlert } from "lucide-react";
import { gsap } from "gsap";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

/**
 * 403 Forbidden Page with modern styling and GSAP entrance animations.
 */
export default function ForbiddenPage() {
  const t = useTranslations("forbidden");
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".forbidden-animate",
        { opacity: 0, y: 30, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: "power3.out",
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <main 
      ref={containerRef}
      className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-6 text-center relative overflow-hidden"
    >
      {/* Decorative subtle background lamp glow */}
      <div className="absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-destructive/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="forbidden-animate shrink-0 p-4 bg-destructive/10 rounded-full text-destructive border border-destructive/20 shadow-xs">
        <ShieldAlert size={48} className="animate-pulse" />
      </div>

      <h1 className="forbidden-animate text-7xl font-extrabold tracking-tight bg-linear-to-tr from-destructive to-destructive/40 bg-clip-text text-transparent">
        403
      </h1>

      <div className="space-y-2 max-w-md">
        <h2 className="forbidden-animate text-2xl font-bold text-foreground">
          {t("title")}
        </h2>
        <p className="forbidden-animate text-sm sm:text-base text-muted-foreground leading-relaxed">
          {t("message")}
        </p>
      </div>

      <div className="forbidden-animate pt-4">
        <Link 
          href="/" 
          className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-hidden cursor-pointer"
        >
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}