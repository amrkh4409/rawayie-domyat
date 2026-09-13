"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Camera, Play, Video, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { ScrollReveal } from "@/components/shared/gsap-animations";
import type { PlaceMediaView } from "@/types/api/place";

interface PlaceMediaGalleryProps {
  media: PlaceMediaView[];
  placeName: string;
  className?: string;
}

function getYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/,
  );
  return match ? match[1] : null;
}

export function PlaceMediaGallery({
  media,
  placeName,
  className,
}: PlaceMediaGalleryProps) {
  const t = useTranslations("places");
  const [activeMediaIndex, setActiveMediaIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveMediaIndex(null);
      }
    };
    if (activeMediaIndex !== null) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeMediaIndex]);

  if (!media || media.length === 0) {
    return null;
  }

  const activeMedia = activeMediaIndex !== null ? media[activeMediaIndex] : null;

  return (
    <ScrollReveal className={cn("flex flex-col gap-5", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold font-heading text-foreground">
          {t("mediaGallery")}
        </h2>
        <span className="rounded-full bg-muted/60 px-3 py-1 text-xs font-semibold text-muted-foreground">
          {media.length} {t("mediaGallery")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
        {media.map((item, index) => {
          const isVideo = item.type === "VIDEO";
          const ytId = isVideo ? getYouTubeId(item.url) : null;
          const thumbSrc =
            item.thumbnailUrl ||
            (ytId
              ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
              : item.url);

          return (
            <div
              key={item.id}
              onClick={() => setActiveMediaIndex(index)}
              className="group relative aspect-video w-full overflow-hidden rounded-2xl bg-muted border border-border/70 cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-primary/60 hover:-translate-y-0.5"
            >
              <Image
                src={thumbSrc}
                alt={item.title || `${placeName} - media ${index + 1}`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />

              {/* Type Badge */}
              <div className="absolute top-2 start-2 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs shadow-xs">
                {isVideo ? (
                  <>
                    <Video className="size-3" />
                    <span>فيديو</span>
                  </>
                ) : (
                  <>
                    <Camera className="size-3" />
                    <span>صورة</span>
                  </>
                )}
              </div>

              {/* Video Play Overlay */}
              {isVideo && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors">
                  <div className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform group-hover:scale-110">
                    <Play className="size-4.5 ms-0.5 fill-current" />
                  </div>
                </div>
              )}

              {/* Caption overlay */}
              {item.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 text-[11px] font-medium text-white/95 line-clamp-1">
                  {item.caption}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Fullscreen Lightbox / Video Modal */}
      {activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveMediaIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col max-h-[90vh] max-w-4xl w-full overflow-hidden rounded-3xl bg-card shadow-2xl border border-border/80"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-3.5">
              <span className="font-bold text-sm text-foreground line-clamp-1">
                {activeMedia.title || placeName}
              </span>
              <button
                type="button"
                onClick={() => setActiveMediaIndex(null)}
                className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer transition-colors"
                aria-label={t("closeCard")}
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Content: Video player or High-Res Image */}
            <div className="relative aspect-video w-full bg-black">
              {activeMedia.type === "VIDEO" ? (
                (() => {
                  const ytId = getYouTubeId(activeMedia.url);
                  return ytId ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                      title={activeMedia.title || placeName}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="size-full border-none"
                    />
                  ) : (
                    <video
                      src={activeMedia.url}
                      controls
                      autoPlay
                      className="size-full"
                    />
                  );
                })()
              ) : (
                <Image
                  src={activeMedia.url}
                  alt={activeMedia.title || placeName}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              )}
            </div>

            {/* Modal Footer / Caption */}
            {activeMedia.caption && (
              <div className="px-5 py-3 text-xs text-muted-foreground border-t border-border/50">
                {activeMedia.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </ScrollReveal>
  );
}
