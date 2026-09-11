"use client";

import { useEffect, useState } from "react";
import { Mail, Navigation } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface TocItem {
  id: string;
  title: string;
}

interface LegalTableOfContentsProps {
  title: string;
  items: TocItem[];
  contactCard: {
    title: string;
    description: string;
    cta: string;
    email: string;
  };
}

export function LegalTableOfContents({
  title,
  items,
  contactCard,
}: LegalTableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "");

  useEffect(() => {
    if (typeof window === "undefined" || items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) {
          setActiveId(visible.target.id);
        }
      },
      {
        rootMargin: "-100px 0% -60% 0%",
        threshold: 0,
      }
    );

    items.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [items]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  };

  return (
    <aside className="w-full lg:w-72 xl:w-80 shrink-0">
      <div className="sticky top-24 flex flex-col gap-6">
        {/* Table of Contents Card */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-xs backdrop-blur-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-border/50 text-foreground font-bold font-heading text-sm">
            <Navigation className="size-4 text-primary" />
            <span>{title}</span>
          </div>

          <nav className="mt-3 flex flex-col gap-1">
            {items.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? "bg-primary/10 text-primary font-bold shadow-2xs"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full transition-all shrink-0 ${
                      isActive
                        ? "bg-primary scale-125"
                        : "bg-muted-foreground/40 group-hover:bg-primary/60"
                    }`}
                  />
                  <span className="line-clamp-1">{item.title}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Legal Contact Card */}
        <div className="rounded-2xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.03] p-5 shadow-xs">
          <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-3">
            <Mail className="size-4" />
          </div>
          <h3 className="text-sm font-bold font-heading text-foreground mb-1.5">
            {contactCard.title}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed mb-4">
            {contactCard.description}
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full rounded-xl text-xs font-semibold border-primary/20 hover:bg-primary/5 hover:text-primary transition-all cursor-pointer"
          >
            <a href={`mailto:${contactCard.email}`}>
              <span>{contactCard.cta}</span>
            </a>
          </Button>
        </div>
      </div>
    </aside>
  );
}
