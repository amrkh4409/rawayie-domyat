"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Compass } from "lucide-react";

import Plasma from "@/components/Plasma";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.hero");
  const siteT = useTranslations("site");
  const prefersReducedMotion = usePrefersReducedMotion();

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
      {/* Animated background plasma */}
      <div className="absolute inset-0 pointer-events-none">
        <Plasma
          color="#0075ff"
          speed={0.4}
          direction="reverse"
          scale={1.4}
          opacity={0.07}
          mouseInteractive={false}
        />
      </div>

      {/* Decorative ambient gradients */}
      <div className="absolute top-1/4 start-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 w-full">
        <div className="flex flex-col gap-6 sm:gap-8 items-center text-center">
          {/* Logo */}
          <div className="hero-logo px-6 sm:px-12 w-full max-w-xs sm:max-w-sm drop-shadow-xs">
            <Image
              src="/logo.svg"
              alt={siteT("name")}
              width={417}
              height={292}
              className="w-full h-auto"
              priority
            />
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
                className="rounded-full px-8 h-12 font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all cursor-pointer"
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