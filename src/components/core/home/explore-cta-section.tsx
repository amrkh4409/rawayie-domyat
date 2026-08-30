"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

gsap.registerPlugin(ScrollTrigger);

export function ExploreCTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.explore");

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 88%",
          toggleActions: "play none none none",
        },
      });

      tl.fromTo(
        ".cta-heading",
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }
      ).fromTo(
        ".cta-btn",
        { opacity: 0, scale: 0.85, x: 30 },
        { opacity: 1, scale: 1, x: 0, duration: 0.6, ease: "back.out(1.6)" },
        "-=0.3"
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-16 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8">
          <div className="cta-heading heading flex flex-col items-center sm:items-start text-center sm:text-start">
            <h2>{t("title")}</h2>
            <p>
              {t("subtitle")}
              <span className="text-primary">.</span>
            </p>
          </div>
          <Button
            size="lg"
            className="cta-btn rounded-full px-10 h-12 font-semibold shrink-0 cursor-pointer"
          >
            {t("cta")}
          </Button>
        </div>
      </div>
    </section>
  );
}
