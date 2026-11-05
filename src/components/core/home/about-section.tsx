"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Compass,
  Gem,
  Landmark,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.about");
  const siteT = useTranslations("site");
  const prefersReducedMotion = usePrefersReducedMotion();

  const pillars = [
    {
      icon: Landmark,
      color: "text-blue-500 dark:text-blue-400 bg-blue-500/10",
      title: t("pillar1Title"),
      desc: t("pillar1Desc"),
    },
    {
      icon: Award,
      color: "text-amber-500 dark:text-amber-400 bg-amber-500/10",
      title: t("pillar2Title"),
      desc: t("pillar2Desc"),
    },
    {
      icon: Gem,
      color: "text-emerald-500 dark:text-emerald-400 bg-emerald-500/10",
      title: t("pillar3Title"),
      desc: t("pillar3Desc"),
    },
  ];

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Heading reveal
      gsap.fromTo(
        ".about-header",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-header",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Narrative text
      gsap.fromTo(
        ".about-narrative",
        { opacity: 0, y: 25 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-narrative",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Pillars
      gsap.fromTo(
        ".about-pillar",
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-pillars-grid",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Side image
      gsap.fromTo(
        ".about-image-card",
        { opacity: 0, scale: 0.95, x: 40 },
        {
          opacity: 1,
          scale: 1,
          x: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-image-card",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="py-16 sm:py-24 lg:py-28 relative overflow-hidden"
    >
      {/* Background ambient lighting */}
      <div className="absolute bottom-0 start-1/4 size-96 rounded-full bg-primary/[0.03] blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Main editorial narrative */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Header */}
            <div className="about-header">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3.5 py-1 text-xs font-bold text-primary mb-3">
                <BookOpenCheck className="size-3.5" />
                <span>{t("title")}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-foreground tracking-tight leading-snug">
                {t("subtitle")}
              </h2>
            </div>

            {/* Editorial pull-quote / narrative */}
            <div className="about-narrative flex flex-col gap-4">
              <div className="border-s-3 border-primary/70 ps-4 sm:ps-5 py-1">
                <p className="text-base sm:text-lg text-foreground/90 font-medium leading-relaxed">
                  {t("para1")}
                </p>
              </div>

              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("para3")}
              </p>
            </div>

            {/* 3 Mission Pillars */}
            <div className="about-pillars-grid grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="about-pillar group rounded-2xl border border-border/70 bg-card/60 p-4 transition-all duration-300 hover:border-primary/40 hover:bg-card/90"
                  >
                    <div
                      className={`size-10 rounded-xl flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110 ${pillar.color}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <h4 className="text-sm font-bold font-heading text-foreground mb-1 group-hover:text-primary transition-colors">
                      {pillar.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Action button */}
            <div className="pt-2">
              <Button
                asChild
                size="lg"
                className="rounded-full px-8 h-12 font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 cursor-pointer"
              >
                <Link href="/articles">
                  <span>{t("cta")}</span>
                  <ArrowRight className="size-4 rtl:rotate-180 ms-2" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="about-image-card relative group w-full max-w-md overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card/80 to-card/40 p-4 shadow-xl backdrop-blur-sm transition-all duration-500 hover:border-primary/30 hover:shadow-2xl">
              <div className="relative overflow-hidden rounded-2xl aspect-[4/5] flex items-center justify-center bg-muted/20">
                <Image
                  src="/about-showcase.svg"
                  alt={siteT("name")}
                  className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-105 dark:hidden"
                  width={500}
                  height={600}
                  priority={false}
                />
                <Image
                  src="/about-showcase-dark.svg"
                  alt={siteT("name")}
                  className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-105 hidden dark:block"
                  width={500}
                  height={600}
                  priority={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent opacity-50 pointer-events-none" />
              </div>

              <div className="mt-3.5 px-2 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-primary block">
                    {siteT("name")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {siteT("tagline")}
                  </span>
                </div>
                <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="size-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}