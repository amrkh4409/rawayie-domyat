"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

gsap.registerPlugin(ScrollTrigger);

export function JoinBenefitsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.join");

  const benefits = [
    { title: t("benefit1.title"), description: t("benefit1.description") },
    { title: t("benefit2.title"), description: t("benefit2.description") },
    { title: t("benefit3.title"), description: t("benefit3.description") },
    { title: t("benefit4.title"), description: t("benefit4.description") },
  ];

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Section heading
      gsap.fromTo(
        ".join-heading",
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".join-heading",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        },
      );

      // Cards scale + fade in with stagger
      gsap.fromTo(
        ".benefit-card",
        { opacity: 0, y: 50, scale: 0.93 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".benefit-card",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        },
      );

      // Card dots animate in with bounce
      gsap.fromTo(
        ".card-dot",
        { scale: 0, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.4,
          stagger: 0.1,
          delay: 0.3,
          ease: "back.out(2)",
          scrollTrigger: {
            trigger: ".benefit-card",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="bg-primary/5 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Heading */}
        <div className="join-heading heading pb-6 sm:pb-8">
          <h2>{t("title")}</h2>
          <p>{t("subtitle")}</p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit) => (
            <div
              key={benefit.title}
              className="benefit-card group flex items-start rounded-xl border border-transparent bg-background/80 p-5 transition-all duration-200 hover:border-primary/20 hover:shadow-md hover:shadow-primary/5 sm:p-6 dark:bg-card/60"
            >
              <div className="flex flex-col gap-2">
                <div className="card-dot mb-1 flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                </div>
                <h3 className="text-base leading-snug font-semibold text-(--title-color) transition-colors duration-200 group-hover:text-primary sm:text-lg">
                  {benefit.title}
                </h3>
                <p className="text-justify text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}

          {/* CTA card */}
          <div className="benefit-card group flex min-h-[160px] items-center justify-center rounded-xl border border-primary/10 bg-background/80 p-6 transition-all duration-200 hover:border-primary/30 hover:shadow-md hover:shadow-primary/10 sm:col-span-2 lg:col-span-1 dark:bg-card/60">
            <div className="flex flex-col items-center gap-4 text-center">
              <h3 className="text-lg leading-snug font-semibold whitespace-pre-line text-(--title-color) transition-colors duration-200 group-hover:text-primary sm:text-xl">
                {t("ctaTitle")}
              </h3>
              <Button
                size="lg"
                className="cursor-pointer rounded-full px-8 font-bold"
              >
                {t("cta")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
