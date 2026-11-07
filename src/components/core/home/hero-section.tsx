"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useTranslations } from "next-intl";
import { Compass } from "lucide-react";

import Plasma from "@/components/Plasma";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useIsDesktop } from "@/hooks/use-media-query";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.hero");
  const homeT = useTranslations("home");
  const siteT = useTranslations("site");
  const prefersReducedMotion = usePrefersReducedMotion();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      // Initial state
      gsap.set(
        [
          ".hero-logo",
          ".hero-title",
          ".hero-subtitle",
          ".hero-actions",
        ],
        {
          opacity: 0,
          y: 25,
        }
      );

      // Staggered entrance timeline
      const tl = gsap.timeline({ delay: 0.1 });

      tl.to(".hero-logo", {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
      })
        .to(
          ".hero-title",
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power3.out",
          },
          "-=0.5"
        )
        .to(
          ".hero-subtitle",
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power3.out",
          },
          "-=0.4"
        )
        .to(
          ".hero-actions",
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "back.out(1.5)",
          },
          "-=0.3"
        );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 overflow-hidden min-h-[75vh] md:min-h-[calc(100vh-90px)] flex items-center bg-radial from-primary/[0.04] via-background to-background"
    >
      {/* Static light gradient background for mobile viewports (zero GPU/CPU overhead) */}
      <div
        data-testid="hero-mobile-light-bg"
        className="absolute inset-0 pointer-events-none md:hidden overflow-hidden"
        aria-hidden="true"
      >
        {/* Overhead spotlight source aura */}
        <div
          className="absolute -top-24 start-1/2 -translate-x-1/2 w-[140%] aspect-[1/1] max-w-[500px] rounded-full opacity-70 dark:opacity-60"
          style={{
            background:
              "radial-gradient(ellipse at 50% 15%, rgba(0, 39, 128, 0.24) 0%, rgba(0, 117, 255, 0.28) 32%, rgba(56, 189, 248, 0.14) 62%, transparent 80%)",
          }}
        />

        {/* Soft vertical light beam */}
        <div
          className="absolute top-0 start-1/2 -translate-x-1/2 w-full max-w-md h-full opacity-75 dark:opacity-65"
          style={{
            background:
              "linear-gradient(180deg, rgba(0, 39, 128, 0.16) 0%, rgba(0, 117, 255, 0.18) 22%, rgba(56, 189, 248, 0.06) 55%, transparent 85%)",
          }}
        />

        {/* Radiant focal light glow behind hero logo & title */}
        <div className="absolute top-1/4 start-1/2 -translate-x-1/2 -translate-y-1/2 size-72 rounded-full bg-gradient-to-b from-primary/25 via-sky-400/15 to-transparent blur-3xl" />

        {/* Subtle top rim light flare */}
        <div className="absolute top-0 start-1/2 -translate-x-1/2 w-48 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent blur-[0.5px]" />
      </div>

      {/* Animated background plasma — rendered strictly on desktop for GPU/CPU power efficiency */}
      {isDesktop && !prefersReducedMotion && (
        <div
          data-testid="hero-desktop-plasma-bg"
          className="absolute inset-0 pointer-events-none hidden md:block"
        >
          <Plasma
            color="#0075ff"
            speed={0.4}
            direction="reverse"
            scale={1.4}
            opacity={0.07}
            mouseInteractive={false}
          />
        </div>
      )}

      {/* Decorative ambient gradients for desktop */}
      <div className="absolute top-1/4 start-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-primary/10 blur-3xl pointer-events-none hidden md:block" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 w-full">
        <div className="flex flex-col gap-6 sm:gap-8 items-center text-center">
          {/* What's New Announcement Pill */}
          <Link
            href="/whats-new"
            className="hero-logo inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary shadow-xs backdrop-blur-xl transition-all duration-300 hover:bg-primary/15 hover:border-primary/50 hover:scale-105 active:scale-95"
          >
            <span className="flex size-2 rounded-full bg-primary animate-ping" />
            <span>{homeT("hero.whatsNewAnnouncement")}</span>
          </Link>

          {/* Logo */}
          <div className="hero-logo px-6 sm:px-12 w-full max-w-xs sm:max-w-sm drop-shadow-xs flex items-center justify-center">
            <BrandLogo size="hero" priority alt={siteT("name")} />
          </div>

          {/* Headline & Subtitle */}
          <div className="flex flex-col gap-4 items-center max-w-3xl">
            <h1
              tabIndex={-1}
              suppressHydrationWarning
              className="hero-title text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-heading text-foreground tracking-tight leading-[1.25] sm:leading-[1.3] focus:outline-hidden"
            >
              {t("title")}
            </h1>
            <p className="hero-subtitle text-sm sm:text-base md:text-lg lg:text-xl text-muted-foreground leading-relaxed sm:leading-relaxed max-w-2xl px-2">
              {t("subtitle")}
            </p>

            {/* Actions */}
            <div className="hero-actions flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 h-12 font-bold text-sm shadow-none hover:shadow-none transition-all cursor-pointer"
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
                className="rounded-full px-8 h-12 font-bold text-sm border-border/80 bg-background/80 hover:bg-accent backdrop-blur-sm transition-all cursor-pointer"
              >
                <Link href="/register">
                  <span>{t("secondaryCta")}</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}