"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  UploadCloud,
  Loader2,
  Trash2,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getMediaById, uploadMedia, validateMediaFile } from "@/lib/api/media";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { MediaPicker } from "./media-picker";

/**
 * Modern Cover Image Picker for the article editor.
 * Features drag-and-drop support, client-side validation, direct 16:9 aspect preview,
 * interactive overlay actions (replace/remove), and seamless state bindings.
 *
 * When editing an article that already HAS a cover (coverImageId set), the
 * preview is hydrated by resolving the media's URL via getMediaById — otherwise
 * the existing cover would never show (a fresh preview URL starts null).
 *
 * State model: `pickedUrl` (a URL the user actively chose this session) and
 * `isRemoved` win over the hydrated `existingCover.url`. No effect is needed —
 * the displayed URL is derived per render, so a stale in-flight cover response
 * can never override a cover the user already picked.
 */
export function CoverImagePicker({
  coverImageId,
  onChange,
  className,
}: {
  coverImageId?: string;
  onChange: (mediaId: string, url: string) => void;
  className?: string;
}) {
  const t = useTranslations("studio.editor");
  const tMedia = useTranslations("media");
  const inputRef = useRef<HTMLInputElement>(null);
  const [pickedUrl, setPickedUrl] = useState<string | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const { data: existingCover } = useQuery({
    queryKey: ["media", "byId", coverImageId],
    queryFn: () => getMediaById(coverImageId as string),
    enabled: Boolean(coverImageId),
    retry: false,
  });

  // Derived — not an effect, so the compiler stays quiet and a stale response
  // can't clobber a freshly picked URL.
  const displayUrl = isRemoved
    ? null
    : (pickedUrl ?? existingCover?.url ?? null);

  const mutation = useMutation({
    mutationFn: (file: File) => uploadMedia(file),
    onSuccess: (media) => {
      setPickedUrl(media.url);
      setIsRemoved(false);
      onChange(media.id, media.url);
    },
    onError: () => {
      toast.error(t("uploadFailed"));
    },
  });

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const invalid: MediaFileValidationCode | null = validateMediaFile(file);
    if (invalid) {
      toast.error(t(invalid));
      return;
    }
    mutation.mutate(file);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPickedUrl(null);
    setIsRemoved(true);
    onChange("", "");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className={cn("w-full space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {displayUrl ? (
        <div className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-border/50 bg-muted/30 shadow-2xs">
          <Image
            src={displayUrl}
            alt="Cover preview"
            fill
            sizes="(max-width: 768px) 100vw, 320px"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            // Defensive: a preview URL that later 404s (e.g. the underlying
            // media was deleted from the library mid-session) must not crash
            // or render a broken image — fall back to the empty dropzone.
            onError={() => {
              setPickedUrl(null);
              setIsRemoved(true);
              onChange("", "");
            }}
          />

          {/* Top indicator badge */}
          <div className="absolute start-2.5 top-2.5 z-10 flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-foreground shadow-xs border border-border/40">
            <CheckCircle2 size={11} className="text-emerald-500" />
            <span>{t("coverImage")}</span>
          </div>

          {/* Hover / Focus Action Bar Overlay */}
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/50 backdrop-blur-xs opacity-0 transition-opacity duration-200 group-hover:opacity-100 p-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={mutation.isPending}
              className="h-8 rounded-xl bg-background/90 hover:bg-background text-foreground text-xs font-semibold shadow-xs cursor-pointer gap-1.5"
            >
              {mutation.isPending ? (
                <Loader2 size={13} className="animate-spin text-primary" />
              ) : (
                <RefreshCw size={13} className="text-primary" />
              )}
              <span>{t("changeImage")}</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleRemove}
              disabled={mutation.isPending}
              className="h-8 rounded-xl text-xs font-semibold shadow-xs cursor-pointer gap-1.5"
            >
              <Trash2 size={13} />
              <span>{t("removeImage")}</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => {
              if (!mutation.isPending) {
                inputRef.current?.click();
              }
            }}
            className={cn(
              "group relative flex aspect-video w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition-all duration-200 select-none",
              isDragging
                ? "border-primary bg-primary/10 scale-[0.99]"
                : "border-border/60 bg-card/30 hover:border-primary/40 hover:bg-card/70 shadow-2xs",
              mutation.isPending && "pointer-events-none opacity-80",
            )}
          >
            {mutation.isPending ? (
              <div className="flex flex-col items-center justify-center gap-2">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span className="text-xs font-semibold text-foreground">
                  {t("saving")}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-1.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                  <UploadCloud size={20} />
                </div>
                <span className="text-xs font-bold text-foreground transition-colors group-hover:text-primary">
                  {t("dragDropCover")}
                </span>
                <span className="text-[10px] text-muted-foreground/80 font-medium">
                  {t("coverFormatsHint")}
                </span>
              </div>
            )}
          </div>

          {/* Alternate path M6 deferred: pick an already-uploaded asset from
              the library instead of uploading a fresh file. Selecting one sets
              the same preview + onChange binding as a fresh upload. */}
          <MediaPicker
            onSelect={(media) => {
              setPickedUrl(media.url);
              setIsRemoved(false);
              onChange(media.id, media.url);
            }}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
              >
                {tMedia("pickerBrowse")}
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}