"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Plus, Route, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

interface MapAddMenuProps {
  onSelectAddPlace: () => void;
  onSelectAddTransportLine: () => void;
  className?: string;
}

const AUTHORIZED_ROLES = ["EDITOR", "ADMIN", "SUPER_ADMIN"];

export function MapAddMenu({
  onSelectAddPlace,
  onSelectAddTransportLine,
  className,
}: MapAddMenuProps) {
  const t = useTranslations("map");
  const { user } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close popup if clicked outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Restrict to authorized users only (EDITOR, ADMIN, SUPER_ADMIN)
  if (!user || !AUTHORIZED_ROLES.includes(user.role)) {
    return null;
  }

  return (
    <div ref={containerRef} className={cn("relative pointer-events-auto", className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-2xl border border-primary/40 bg-primary/90 hover:bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground shadow-none backdrop-blur-xl transition-all hover:scale-102 cursor-pointer select-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={t("add")}
      >
        <Plus className={cn("size-4 transition-transform duration-200", isOpen && "rotate-45")} />
        <span className="font-heading">{t("add")}</span>
      </button>

      {/* Popover Menu */}
      {isOpen && (
        <div className="absolute top-full end-0 mt-2 z-40 flex flex-col gap-1.5 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/20 dark:border-white/10 bg-background/95 dark:bg-zinc-900/95 p-2 shadow-xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onSelectAddPlace();
            }}
            className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-xs font-bold text-foreground hover:bg-primary/10 hover:text-primary transition-colors text-start cursor-pointer group"
          >
            <div className="flex size-7 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <MapPin className="size-3.5" />
            </div>
            <span>{t("addPlace")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onSelectAddTransportLine();
            }}
            className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-xs font-bold text-foreground hover:bg-primary/10 hover:text-primary transition-colors text-start cursor-pointer group"
          >
            <div className="flex size-7 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Route className="size-3.5" />
            </div>
            <span>{t("addTransportLine")}</span>
          </button>
        </div>
      )}
    </div>
  );
}
