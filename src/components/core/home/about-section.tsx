"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import Image from "next/image";

import { Button } from "@/components/ui/button";

gsap.registerPlugin(ScrollTrigger);

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.about");
  const siteT = useTranslations("site");

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Heading fades up
      gsap.fromTo(
        ".about-heading",
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-heading",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Paragraphs stagger in
      gsap.fromTo(
        ".about-para",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.18,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-para",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Button slides up
      gsap.fromTo(
        ".about-btn",
        { opacity: 0, y: 20, scale: 0.9 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          delay: 0.5,
          ease: "back.out(1.5)",
          scrollTrigger: {
            trigger: ".about-btn",
            start: "top 90%",
            toggleActions: "play none none none",
          },
        }
      );

      // Side image slides from right
      gsap.fromTo(
        ".about-image",
        { opacity: 0, x: 80 },
        {
          opacity: 1,
          x: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".about-image",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-16 sm:py-20 lg:py-24 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex lg:flex-row flex-col gap-8 lg:gap-12">
          {/* Text content */}
          <div className="flex flex-col flex-2 gap-5 lg:py-10">
            <div className="about-heading heading">
              <h2>{t("title")}</h2>
              <p>
                {t("subtitle")}
                <span className="text-primary">.</span>
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <p className="about-para text-sm sm:text-base text-justify text-muted-foreground leading-relaxed sm:leading-loose">
                {t("para1")}
              </p>
              <p className="about-para text-sm sm:text-base text-justify text-muted-foreground leading-relaxed sm:leading-loose">
                {t.rich("para2", { b: (chunks) => <b>{chunks}</b> })}
              </p>
              <p className="about-para text-sm sm:text-base text-muted-foreground font-medium">
                <b>{t("para3")}</b>
              </p>
            </div>

            <Button size="lg" className="about-btn rounded-full w-fit px-8 mt-2 cursor-pointer">
              {t("cta")}
            </Button>
          </div>

          {/* Side image — only on lg+ */}
          <div className="about-image flex-1 hidden lg:flex items-center justify-center relative">
            <Image
              src="/image2.png"
              className="w-full max-w-[420px] h-auto object-contain"
              alt={siteT("name")}
              width={507}
              height={607}
            />
          </div>
        </div>
      </div>
    </section>
  );
}