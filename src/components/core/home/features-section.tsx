"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import Image from "next/image";

gsap.registerPlugin(ScrollTrigger);

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const t = useTranslations("core.home.features");
  const siteT = useTranslations("site");

  const features = [
    { number: 1, title: t("item1.title"), description: t("item1.description") },
    { number: 2, title: t("item2.title"), description: t("item2.description") },
    { number: 3, title: t("item3.title"), description: t("item3.description") },
    { number: 4, title: t("item4.title"), description: t("item4.description") },
    { number: 5, title: t("item5.title"), description: t("item5.description") },
  ];

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Image slides in from the left
      gsap.fromTo(
        ".features-image",
        { opacity: 0, x: -70 },
        {
          opacity: 1,
          x: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".features-image",
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );

      // Heading fades up
      gsap.fromTo(
        ".features-heading",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".features-heading",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Each list item animates in with stagger
      gsap.fromTo(
        ".feature-item",
        { opacity: 0, x: 50 },
        {
          opacity: 1,
          x: 0,
          duration: 0.65,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".feature-item",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );

      // Number boxes get a little scale bounce
      gsap.fromTo(
        ".feature-number",
        { scale: 0.5, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.5,
          stagger: 0.14,
          ease: "back.out(1.7)",
          delay: 0.2,
          scrollTrigger: {
            trigger: ".feature-item",
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="py-16 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row items-start gap-10 lg:gap-16">
          {/* Image — hidden on mobile */}
          <div className="features-image hidden lg:flex flex-1 sticky top-24 self-start">
            <Image
              src="/Image.png"
              alt={siteT("name")}
              className="w-full h-auto"
              width={507}
              height={507}
            />
          </div>

          {/* Features list */}
          <div className="flex-1 lg:flex-[1.2]">
            <h2 className="features-heading text-2xl sm:text-3xl font-bold text-foreground mb-6 sm:mb-8 font-heading">
              {t("heading")}<span className="text-primary">؟</span>
            </h2>

            <ul className="group/list flex flex-col gap-5 sm:gap-6">
              {features.map((feature) => (
                <li
                  key={feature.number}
                  className="feature-item group flex flex-row items-start gap-4 cursor-pointer"
                >
                  <div
                    className={`feature-number shrink-0 w-11 h-11 sm:w-12 sm:h-12 transition-all duration-300 flex items-center justify-center font-bold text-xl sm:text-2xl text-white ${
                      feature.number === 1
                        ? "bg-primary group-hover/list:bg-primary/10 group-hover:bg-primary!"
                        : "bg-primary/10 group-hover:bg-primary!"
                    }`}
                  >
                    {feature.number}
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-medium text-(--title-color) transition-colors group-hover:text-primary leading-tight">
                      {feature.title}
                    </h3>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}