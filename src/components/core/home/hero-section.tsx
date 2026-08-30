"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useTranslations } from "next-intl";
import Image from "next/image";

import Plasma from "@/components/Plasma";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.hero");
  const siteT = useTranslations("site");
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      // Initial state — hide everything
      gsap.set([".hero-logo", ".hero-title", ".hero-subtitle", ".hero-btn"], {
        opacity: 0,
        y: 30,
      });

      // Staggered entrance timeline
      const tl = gsap.timeline({ delay: 0.1 });

      tl.to(".hero-logo", {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: "power3.out",
      })
        .to(
          ".hero-title",
          { 
            opacity: 1, 
            y: 0, 
            duration: 0.8, 
            ease: "power3.out",
            onComplete: () => {
              const el = document.querySelector('.hero-title');
              if (el) el.classList.add('text-lamp');
            }
          },
          "-=0.5"
        )
        .to(
          ".hero-subtitle",
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" },
          "-=0.4"
        )
        .to(
          ".hero-btn",
          { opacity: 1, y: 0, duration: 0.6, ease: "back.out(1.6)" },
          "-=0.3"
        );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="relative pt-28 sm:pt-32 pb-16 sm:pb-20 overflow-hidden min-h-[70vh] md:min-h-[calc(100vh-100px)] flex items-center"
    >
      {/* Animated background */}
      <div className="absolute inset-0">
        <Plasma
          color="#001a39"
          speed={0.6}
          direction="reverse"
          scale={1.5}
          opacity={0.1}
          mouseInteractive={false}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 w-full">
        <div className="flex flex-col gap-8 sm:gap-12 items-center text-center">
          {/* Logo */}
          <div className="hero-logo px-8 sm:px-16 md:px-20 w-full max-w-xs sm:max-w-sm md:max-w-md">
            <Image
              src="/logo.svg"
              alt={siteT("name")}
              width={417}
              height={292}
              className="w-full h-auto"
              priority
            />
          </div>

          {/* Text + CTA */}
          <div className="flex flex-col gap-4 sm:gap-5 items-center max-w-2xl">
            <h1 className="hero-title text-2xl sm:text-3xl lg:text-5xl font-semibold bg-linear-to-tr from-primary to-primary/25 bg-clip-text text-transparent pb-1 leading-tight">
              {t("title")}
            </h1>
            <p className="hero-subtitle text-base sm:text-lg lg:text-2xl leading-7 sm:leading-8 lg:leading-10 text-muted-foreground text-center px-2">
              {t("subtitle")}
            </p>
            <Button
              variant="default"
              size="lg"
              className="hero-btn rounded-full mt-2 px-8 font-bold cursor-pointer"
            >
              {t("cta")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}