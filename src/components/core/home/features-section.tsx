"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import Image from "next/image";
import {
  BookOpen,
  Building2,
  Compass,
  MapPin,
  Sparkles,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.features");
  const siteT = useTranslations("site");
  const prefersReducedMotion = usePrefersReducedMotion();

  const features = [
    {
      number: "01",
      icon: BookOpen,
      color: "text-blue-500 dark:text-blue-400 bg-blue-500/10",
      title: t("item1.title"),
      description: t("item1.description"),
    },
    {
      number: "02",
      icon: Compass,
      color: "text-emerald-500 dark:text-emerald-400 bg-emerald-500/10",
      title: t("item2.title"),
      description: t("item2.description"),
    },
    {
      number: "03",
      icon: Sparkles,
      color: "text-amber-500 dark:text-amber-400 bg-amber-500/10",
      title: t("item3.title"),
      description: t("item3.description"),
    },
    {
      number: "04",
      icon: MapPin,
      color: "text-rose-500 dark:text-rose-400 bg-rose-500/10",
      title: t("item4.title"),
      description: t("item4.description"),
    },
    {
      number: "05",
      icon: Building2,
      color: "text-violet-500 dark:text-violet-400 bg-violet-500/10",
      title: t("item5.title"),
      description: t("item5.description"),
    },
  ];

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Heading reveal
      gsap.fromTo(
        ".features-header",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".features-header",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Showcase Image container
      gsap.fromTo(
        ".features-showcase",
        { opacity: 0, scale: 0.95, y: 30 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".features-showcase",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      // Feature cards staggered entrance
      gsap.fromTo(
        ".feature-card",
        { opacity: 0, y: 25 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".feature-cards-container",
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
      {/* Subtle ambient lighting */}
      <div className="absolute top-1/2 start-0 -translate-y-1/2 size-96 rounded-full bg-primary/[0.03] blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="features-header max-w-2xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3.5 py-1 text-xs font-bold text-primary mb-3">
            <Compass className="size-3.5" />
            <span>{t("heading")}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-foreground tracking-tight leading-snug">
            {t("headingQuestion")}
          </h2>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Showcase visual banner/image */}
          <div className="features-showcase lg:col-span-5 lg:sticky lg:top-28">
            <div className="relative group overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-b from-card/80 via-card/50 to-card/90 p-3 sm:p-4 shadow-xl backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:shadow-2xl hover:shadow-primary/5">
              <div className="relative overflow-hidden rounded-2xl aspect-[4/3] sm:aspect-[16/10] lg:aspect-square flex items-center justify-center bg-muted/30">
                <Image
                  src="/Image.png"
                  alt={siteT("name")}
                  className="w-full h-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                  width={507}
                  height={507}
                  priority={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-60 pointer-events-none" />
              </div>
              <div className="p-3 sm:p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider block">
                    {siteT("tagline")}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {siteT("name")}
                  </span>
                </div>
                <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="size-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Feature Cards List */}
          <div className="feature-cards-container lg:col-span-7 flex flex-col gap-4 sm:gap-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.number}
                  className="feature-card group relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 p-5 sm:p-6 backdrop-blur-xs transition-all duration-300 hover:border-primary/40 hover:bg-card/90 hover:shadow-lg hover:shadow-primary/5 cursor-default"
                >
                  <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
                    {/* Icon squircle */}
                    <div
                      className={`shrink-0 size-12 sm:size-13 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${feature.color}`}
                    >
                      <Icon className="size-6" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h3 className="text-base sm:text-lg font-bold font-heading text-foreground group-hover:text-primary transition-colors">
                          {feature.title}
                        </h3>
                        <span className="text-xs font-mono font-bold text-muted-foreground/60 bg-muted/60 px-2 py-0.5 rounded-md">
                          {feature.number}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}