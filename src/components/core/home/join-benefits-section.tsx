"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  BellRing,
  BookmarkCheck,
  MessageSquare,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function JoinBenefitsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.join");
  const prefersReducedMotion = usePrefersReducedMotion();

  const benefits = [
    {
      icon: Sparkles,
      color: "text-amber-500 dark:text-amber-400 bg-amber-500/10",
      title: t("benefit1.title"),
      description: t("benefit1.description"),
    },
    {
      icon: BellRing,
      color: "text-blue-500 dark:text-blue-400 bg-blue-500/10",
      title: t("benefit2.title"),
      description: t("benefit2.description"),
    },
    {
      icon: Users,
      color: "text-emerald-500 dark:text-emerald-400 bg-emerald-500/10",
      title: t("benefit3.title"),
      description: t("benefit3.description"),
    },
    {
      icon: BookmarkCheck,
      color: "text-violet-500 dark:text-violet-400 bg-violet-500/10",
      title: t("benefit4.title"),
      description: t("benefit4.description"),
    },
  ];

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Section heading
      gsap.fromTo(
        ".join-header",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".join-header",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Benefit cards
      gsap.fromTo(
        ".benefit-card",
        { opacity: 0, y: 30, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".benefit-grid",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      // Community Banner
      gsap.fromTo(
        ".join-banner",
        { opacity: 0, y: 25 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".join-banner",
            start: "top 90%",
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
      className="py-16 sm:py-24 lg:py-28 relative overflow-hidden bg-muted/40 border-y border-border/50"
    >
      {/* Decorative coastal gradient blob */}
      <div className="absolute -bottom-24 end-0 size-96 rounded-full bg-primary/[0.04] blur-3xl pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="join-header max-w-2xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3.5 py-1 text-xs font-bold text-primary mb-3">
            <UserCheck className="size-3.5" />
            <span>{t("title")}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-foreground tracking-tight leading-snug">
            {t("subtitle")}
          </h2>
        </div>

        {/* Balanced 4-card Grid */}
        <div className="benefit-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 mb-8 sm:mb-10">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div
                key={benefit.title}
                className="benefit-card group relative flex flex-col justify-between rounded-2xl border border-border/70 bg-card/80 p-6 backdrop-blur-xs transition-all duration-300 hover:border-primary/40 hover:bg-card hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
              >
                <div>
                  {/* Icon squircle */}
                  <div
                    className={`size-12 rounded-2xl flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110 ${benefit.color}`}
                  >
                    <Icon className="size-6" />
                  </div>

                  {/* Title & Desc */}
                  <h3 className="text-lg font-bold font-heading text-foreground mb-2 group-hover:text-primary transition-colors">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Full-width Community Highlight Banner */}
        <div className="join-banner relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-r from-primary/[0.08] via-primary/[0.04] to-secondary/[0.08] p-6 sm:p-8 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-start">
            <div className="max-w-xl">
              <h3 className="text-xl sm:text-2xl font-bold font-heading text-foreground mb-2 leading-snug whitespace-pre-line">
                {t("ctaTitle")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("subtitle")}
              </p>
            </div>

            <Button
              asChild
              size="lg"
              className="rounded-full px-8 h-12 font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 shrink-0 cursor-pointer"
            >
              <Link href="/register">
                <span>{t("cta")}</span>
                <ArrowRight className="size-4 rtl:rotate-180 ms-2" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

