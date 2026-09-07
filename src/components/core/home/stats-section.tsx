"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import {
  Activity,
  ArrowRight,
  BookOpen,
  FolderTree,
  UserPlus,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

export function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.stats");
  const prefersReducedMotion = usePrefersReducedMotion();

  const stats = [
    {
      id: "members",
      target: 306,
      suffix: "K+",
      label: t("members"),
      icon: Users,
      color: "text-blue-500 dark:text-blue-400 bg-blue-500/10",
    },
    {
      id: "articles",
      target: 520,
      suffix: "+",
      label: t("articles"),
      icon: BookOpen,
      color: "text-emerald-500 dark:text-emerald-400 bg-emerald-500/10",
    },
    {
      id: "categories",
      target: 14,
      suffix: "+",
      label: t("categories"),
      icon: FolderTree,
      color: "text-amber-500 dark:text-amber-400 bg-amber-500/10",
    },
    {
      id: "engagement",
      target: 98,
      suffix: "%",
      label: t("engagement"),
      icon: Activity,
      color: "text-violet-500 dark:text-violet-400 bg-violet-500/10",
    },
  ];

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Header / card reveal
      gsap.fromTo(
        ".stat-card",
        { opacity: 0, y: 30, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".stats-grid",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      // Animate the counters
      stats.forEach((stat) => {
        const el = document.querySelector<HTMLSpanElement>(
          `.stat-counter-${stat.id}`
        );
        if (el) {
          const counterObj = { val: 0 };
          gsap.to(counterObj, {
            val: stat.target,
            duration: 2,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              toggleActions: "play none none none",
            },
            onUpdate: () => {
              el.textContent = Math.round(counterObj.val).toLocaleString();
            },
          });
        }
      });

      // Join banner
      gsap.fromTo(
        ".stats-cta-box",
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: 0.3,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".stats-cta-box",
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
      className="py-16 sm:py-20 lg:py-24 relative overflow-hidden bg-primary/[0.02] border-y border-border/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* 4 Stats Grid */}
        <div className="stats-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-10 sm:mb-12">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.id}
                className="stat-card group relative overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-6 backdrop-blur-xs transition-all duration-300 hover:border-primary/40 hover:bg-card hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`size-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${stat.color}`}
                  >
                    <Icon className="size-6" />
                  </div>
                  <span className="text-xs font-mono font-semibold text-primary/70 bg-primary/[0.08] px-2.5 py-0.5 rounded-full">
                    {stat.suffix}
                  </span>
                </div>

                <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-foreground mb-1 tracking-tight flex items-baseline">
                  <span className={`stat-counter-${stat.id}`}>
                    {prefersReducedMotion ? stat.target : 0}
                  </span>
                  <span className="text-primary text-2xl sm:text-3xl font-bold ms-1">
                    {stat.suffix}
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Join CTA sub-banner */}
        <div className="stats-cta-box rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-8 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-start">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <UserPlus className="size-6" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold font-heading text-foreground">
                {t("joinTitle")}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {t("members")}
              </p>
            </div>
          </div>

          <Button
            asChild
            size="lg"
            className="rounded-full px-8 h-11 font-bold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 shrink-0 cursor-pointer"
          >
            <Link href="/register">
              <span>{t("join")}</span>
              <ArrowRight className="size-4 rtl:rotate-180 ms-2" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

