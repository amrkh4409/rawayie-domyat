"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface DropdownChild {
  id: string;
  href: string;
  label: string;
  active: boolean;
  target?: string;
}

interface NavItemDropdownProps {
  label: string;
  active: boolean;
  childrenItems: DropdownChild[];
  triggerClassName: (state: { open: boolean; active: boolean }) => string;
  tone?: "glass" | "editorial" | "minimal";
  panelClassName?: string;
}

export function NavItemDropdown({
  label,
  active,
  childrenItems,
  triggerClassName,
  tone = "glass",
  panelClassName,
}: NavItemDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={triggerClassName({ open, active })}
      >
        <span>{label}</span>
        <ChevronDown
          className={cn(
            "size-3.5 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute top-full start-0 mt-2 z-50 flex flex-col gap-1 min-w-[200px] rounded-2xl border border-border/80 dark:border-white/15 bg-card/95 dark:bg-[#0c1017]/95 p-2 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150",
            panelClassName,
          )}
        >
          {childrenItems.map((child) => (
            <Link
              key={child.id}
              href={child.href}
              target={child.target || "_self"}
              onClick={() => setOpen(false)}
              className={cn(
                "group flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold rounded-xl transition-colors",
                child.active
                  ? "bg-primary/10 text-primary font-bold"
                  : "text-foreground/90 hover:bg-primary/10 hover:text-primary",
              )}
            >
              <span className="truncate">{child.label}</span>
              {child.target === "_blank" && (
                <ExternalLink className="size-3 opacity-60 group-hover:opacity-100" />
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

