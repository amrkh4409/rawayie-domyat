"use client";

import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CookieTriggerButtonProps {
  label: string;
  variant?: "outline" | "ghost" | "link";
  className?: string;
}

export function CookieTriggerButton({
  label,
  variant = "outline",
  className = "",
}: CookieTriggerButtonProps) {
  const handleOpenCookieSettings = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-cookie-settings"));
    }
  };

  if (variant === "ghost" || variant === "link") {
    return (
      <button
        type="button"
        onClick={handleOpenCookieSettings}
        className={`hover:text-primary transition-colors cursor-pointer inline-flex items-center gap-1 ${className}`}
      >
        <Cookie className="size-3 text-primary/70" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleOpenCookieSettings}
      className={`inline-flex items-center gap-2 rounded-xl border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary font-semibold text-xs transition-all shadow-2xs cursor-pointer ${className}`}
    >
      <Cookie className="size-4" />
      <span>{label}</span>
    </Button>
  );
}
