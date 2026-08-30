"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { MediaUploader } from "./media-uploader";
import type { MediaResponseDto } from "@/types/api/media";

/**
 * Editor cover-image field. Fresh uploads preview instantly (the backend
 * re-encodes to webp, so the returned URL is what gets persisted). The
 * browse-existing-library variant (MediaPicker) is deferred to M9 — this
 * milestone only needs fresh upload to unblock article creation.
 */
export function CoverImagePicker({
  coverImageId,
  onChange,
}: {
  coverImageId?: string;
  onChange: (mediaId: string, url: string) => void;
}) {
  const t = useTranslations("studio.editor");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // coverImageId is the editor's controlled "current selection" binding —
  // consumed by the M9 MediaPicker preselect; uploads flow through onChange.
  void coverImageId;

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{t("coverImage")}</label>
      {previewUrl && (
        <div className="aspect-video overflow-hidden rounded-md bg-muted">
          <Image
            src={previewUrl}
            alt=""
            width={480}
            height={270}
            className="size-full object-cover"
          />
        </div>
      )}
      <MediaUploader
        onUploaded={(media: MediaResponseDto) => {
          setPreviewUrl(media.url);
          onChange(media.id, media.url);
        }}
      />
    </div>
  );
}