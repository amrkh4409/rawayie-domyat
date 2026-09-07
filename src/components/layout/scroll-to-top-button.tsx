"use client";

import { ArrowUp } from "lucide-react";

export function ScrollToTopButton({ label }: { label: string }) {
  const handleClick = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className="group inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 hover:bg-primary/10 hover:border-primary/40 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-all duration-300 shadow-2xs backdrop-blur-xs cursor-pointer"
    >
      <span>{label}</span>
      <ArrowUp className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
    </button>
  );
}
