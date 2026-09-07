"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FolderTree,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function ExploreCTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.explore");
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });

      tl.fromTo(
        ".explore-card",
        { opacity: 0, y: 35, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }
      )
        .fromTo(
          ".explore-badge",
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" },
          "-=0.4"
        )
        .fromTo(
          ".explore-heading",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" },
          "-=0.3"
        )
        .fromTo(
          ".explore-actions",
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.5)" },
          "-=0.2"
        );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section ref={sectionRef} className="py-16 sm:py-24 lg:py-28 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="explore-card relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-card via-card/90 to-primary/[0.08] p-8 sm:p-12 lg:p-16 shadow-2xl backdrop-blur-sm">
          {/* Maritime watermark emblem */}
          <Compass className="size-72 sm:size-96 absolute -bottom-16 -end-16 text-primary/[0.04] pointer-events-none" />

          {/* Radial glow */}
          <div className="absolute top-0 start-1/2 -translate-x-1/2 size-80 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center max-w-2xl mx-auto">
            {/* Pill */}
            <div className="explore-badge inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.08] px-4 py-1 text-xs font-bold text-primary mb-5 backdrop-blur-xs">
              <Sparkles className="size-3.5 text-primary" />
              <span>{t("title")}</span>
            </div>

            {/* Heading */}
            <h2 className="explore-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-foreground tracking-tight leading-snug mb-3">
              {t("subtitle")}
            </h2>

            {/* Actions cluster */}
            <div className="explore-actions flex flex-wrap items-center justify-center gap-3.5 pt-4 mb-8">
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 h-12 font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 cursor-pointer"
              >
                <Link href="/articles">
                  <Compass className="size-4 me-2" />
                  <span>{t("cta")}</span>
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-8 h-12 font-bold text-sm border-border/80 bg-background/80 hover:bg-accent backdrop-blur-sm cursor-pointer"
              >
                <Link href="/categories">
                  <FolderTree className="size-4 me-2" />
                  <span>{t("secondaryCta")}</span>
                </Link>
              </Button>
            </div>

            {/* Social proof tags */}
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                <span>محتوى ثقافي وتراثي موثق</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                <span>تغطية شاملة لمحافظة دمياط</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                <span>منصة حرة للمبدعين والكتاب</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

