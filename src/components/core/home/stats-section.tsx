"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

gsap.registerPlugin(ScrollTrigger);

export function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.stats");

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Both panels slide in from their respective sides
      gsap.fromTo(
        ".stats-members",
        { opacity: 0, x: -60 },
        {
          opacity: 1,
          x: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".stats-members",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      gsap.fromTo(
        ".stats-join",
        { opacity: 0, x: 60 },
        {
          opacity: 1,
          x: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".stats-join",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      // Animate the counter number
      const counterEl = document.querySelector<HTMLSpanElement>(".stats-counter");
      if (counterEl) {
        const obj = { value: 0 };
        gsap.to(obj, {
          value: 306,
          duration: 2.5,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".stats-counter",
            start: "top 80%",
            toggleActions: "play none none none",
          },
          onUpdate: () => {
            counterEl.textContent = Math.round(obj.value).toString();
          },
        });
      }

      // CTA button bounces in
      gsap.fromTo(
        ".stats-btn",
        { opacity: 0, scale: 0.85, y: 20 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.7,
          delay: 0.3,
          ease: "back.out(1.7)",
          scrollTrigger: {
            trigger: ".stats-btn",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef}>
      <div className="flex flex-col sm:flex-row">
        {/* Members count */}
        <div className="stats-members flex-1 bg-secondary/10 p-6 sm:p-8">
          <div className="flex flex-col items-center justify-center gap-3 min-h-[200px] sm:min-h-[300px] md:min-h-[380px] lg:min-h-[440px]">
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold bg-linear-to-r from-secondary to-secondary/50 bg-clip-text text-transparent pb-1.5 inline-block text-center font-heading">
              {t("members")}
            </h3>
            <p className="text-5xl md:text-6xl font-bold">
              <span className="stats-counter">0</span>
              <span className="text-secondary">K</span>
            </p>
          </div>
        </div>

        {/* Join CTA */}
        <div className="stats-join flex-1 bg-primary/10 p-6 sm:p-8">
          <div className="flex flex-col items-center justify-center gap-4 min-h-[200px] sm:min-h-[300px] md:min-h-[380px] lg:min-h-[440px]">
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold bg-linear-to-r from-primary to-primary/50 bg-clip-text text-transparent pb-1.5 inline-block text-center font-heading">
              {t("joinTitle")}
            </h3>
            <Button
              size="lg"
              className="stats-btn rounded-full py-2.5 px-8 font-semibold cursor-pointer"
            >
              {t("join")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
