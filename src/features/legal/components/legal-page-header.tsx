"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Calendar, Clock, Printer, Scale, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

interface LegalPageHeaderProps {
  activePage: "terms" | "privacy";
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  readingTime: string;
  printLabel: string;
  termsTabLabel: string;
  privacyTabLabel: string;
}

export function LegalPageHeader({
  activePage,
  badge,
  title,
  subtitle,
  lastUpdated,
  readingTime,
  printLabel,
  termsTabLabel,
  privacyTabLabel,
}: LegalPageHeaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReducedMotion) return;

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from("[data-legal-badge]", {
        opacity: 0,
        y: 15,
        duration: 0.5,
      })
        .from(
          "[data-legal-title]",
          {
            opacity: 0,
            y: 20,
            duration: 0.6,
          },
          "-=0.3"
        )
        .from(
          "[data-legal-subtitle]",
          {
            opacity: 0,
            y: 15,
            duration: 0.5,
          },
          "-=0.3"
        )
        .from(
          "[data-legal-meta]",
          {
            opacity: 0,
            y: 10,
            duration: 0.4,
          },
          "-=0.2"
        )
        .from(
          "[data-legal-tabs]",
          {
            opacity: 0,
            scale: 0.96,
            duration: 0.4,
          },
          "-=0.2"
        );
    },
    { scope: containerRef, dependencies: [prefersReducedMotion] }
  );

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const Icon = activePage === "terms" ? Scale : ShieldCheck;

  return (
    <div
      ref={containerRef}
      className="relative border-b border-border/70 pb-8 sm:pb-12 pt-6 sm:pt-10 overflow-hidden"
    >
      {/* Ambient background glow */}
      <div className="absolute top-0 start-1/4 size-72 rounded-full bg-primary/[0.04] blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top Badge & Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            data-legal-badge
            className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1 text-xs font-semibold text-primary"
          >
            <Icon className="size-3.5 text-primary" />
            <span>{badge}</span>
          </div>

          {/* Tab Switcher */}
          <div
            data-legal-tabs
            className="inline-flex items-center p-1 rounded-full border border-border/80 bg-muted/50 backdrop-blur-xs text-xs font-medium"
          >
            <Link
              href="/terms"
              className={`rounded-full px-4 py-1.5 transition-all ${
                activePage === "terms"
                  ? "bg-card text-foreground font-bold shadow-xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {termsTabLabel}
            </Link>
            <Link
              href="/privacy"
              className={`rounded-full px-4 py-1.5 transition-all ${
                activePage === "privacy"
                  ? "bg-card text-foreground font-bold shadow-xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {privacyTabLabel}
            </Link>
          </div>
        </div>

        {/* Title */}
        <h1
          data-legal-title
          className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight leading-tight"
        >
          {title}
        </h1>

        {/* Subtitle */}
        <p
          data-legal-subtitle
          className="text-base sm:text-lg text-muted-foreground max-w-3xl leading-relaxed"
        >
          {subtitle}
        </p>

        {/* Metadata & Actions */}
        <div
          data-legal-meta
          className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-muted-foreground border-t border-border/40"
        >
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Calendar className="size-3.5 text-primary" />
              <span>{lastUpdated}</span>
            </span>
            <span className="text-border">•</span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-secondary" />
              <span>{readingTime}</span>
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handlePrint}
            className="h-8 rounded-full text-xs text-muted-foreground hover:text-foreground print:hidden cursor-pointer"
          >
            <Printer className="size-3.5 me-1.5 text-primary" />
            <span>{printLabel}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
