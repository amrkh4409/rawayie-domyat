"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// Register ScrollTrigger client-side
if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ScrollTrigger } = require("gsap/ScrollTrigger");
  gsap.registerPlugin(ScrollTrigger);
}

/** Hook to check if the user prefers reduced motion */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const listener = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    mediaQuery.addEventListener("change", listener);
    return () => {
      mediaQuery.removeEventListener("change", listener);
    };
  }, []);

  return reduced;
}

interface AnimationProps {
  children: React.ReactNode;
  duration?: number;
  delay?: number;
  y?: number;
  className?: string;
}

export function FadeInUp({
  children,
  duration = 0.8,
  delay = 0,
  y = 30,
  className = "",
}: AnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReduced) return;

      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: "power3.out",
        }
      );
    },
    { scope: containerRef }
  );

  return (
    <div
      ref={containerRef}
      className={`${className} ${prefersReduced ? "" : "opacity-0"}`}
      style={prefersReduced ? undefined : { opacity: 0 }}
    >
      {children}
    </div>
  );
}

export function StaggerContainer({
  children,
  selector = "> *",
  duration = 0.6,
  delay = 0,
  stagger = 0.1,
  y = 20,
  className = "",
}: AnimationProps & { selector?: string; stagger?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReduced) return;

      const elements = containerRef.current?.querySelectorAll(selector);
      if (!elements || elements.length === 0) return;

      gsap.fromTo(
        elements,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          stagger,
          delay,
          ease: "power3.out",
        }
      );
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

export function ScrollReveal({
  children,
  duration = 0.8,
  delay = 0,
  y = 40,
  className = "",
}: AnimationProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const prefersReduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (prefersReduced) return;

      gsap.fromTo(
        elementRef.current,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: "power3.out",
          scrollTrigger: {
            trigger: elementRef.current,
            start: "top 85%",
            toggleActions: "play none none none",
          },
        }
      );
    },
    { scope: elementRef }
  );

  return (
    <div
      ref={elementRef}
      className={`${className} ${prefersReduced ? "" : "opacity-0"}`}
      style={prefersReduced ? undefined : { opacity: 0 }}
    >
      {children}
    </div>
  );
}
