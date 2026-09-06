"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { Link } from "@/i18n/navigation";
import type { ArticleFlatView } from "@/types/api/article";

/**
 * §18 Hero — the single most important story. Entrance choreography runs ONCE
 * on load (useGSAP with `dependencies` keeps it from re-firing on re-render);
 * with OS reduced-motion the timeline is skipped entirely so content is never
 * hidden or delayed (§17). Content is SSR-visible (`.from()` only animates
 * AFTER first paint, toward the visible state).
 */
export function HeroSection({ article }: { article: ArticleFlatView }) {
  const t = useTranslations("home.hero");
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.from("[data-hero-eyebrow]", { opacity: 0, y: 12, duration: 0.4 })
        .from("[data-hero-title]", { opacity: 0, y: 16, duration: 0.5 }, "-=0.2")
        .from("[data-hero-excerpt]", { opacity: 0, y: 16, duration: 0.5 }, "-=0.3");
    },
    { scope: containerRef, dependencies: [reducedMotion] },
  );

  return (
    <div
      ref={containerRef}
      className="grid gap-6 md:grid-cols-2 md:items-center"
    >
      <div>
        <p data-hero-eyebrow className="text-sm font-medium text-primary">
          {t("eyebrow")}
        </p>
        <Link href={`/articles/${article.slug}`}>
          <h1
            data-hero-title
            className="mt-2 text-3xl font-bold sm:text-4xl md:text-5xl"
          >
            {article.title}
          </h1>
        </Link>
        {article.excerpt && (
          <p data-hero-excerpt className="mt-4 text-lg text-muted-foreground">
            {article.excerpt}
          </p>
        )}
      </div>
      <div className="aspect-video overflow-hidden rounded-lg bg-muted">
        <Image
          src={article.cover?.url ?? "/images/article-fallback.webp"}
          alt={article.cover?.alt ?? ""}
          width={960}
          height={540}
          className="size-full object-cover"
        />
      </div>
    </div>
  );
}