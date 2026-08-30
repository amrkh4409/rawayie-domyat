"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { uploadMedia, validateMediaFile } from "@/lib/api/media";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import type { MediaResponseDto } from "@/types/api/media";

/**
 * Drag-and-drop + file-input image uploader. Real validation (type allow-list,
 * 5MB cap) runs BEFORE any network I/O — an invalid file never leaves the
 * browser, which is exactly the §39.12 gap this closes (backend 500s on bad
 * uploads instead of 400'ing). `code` keys straight into the message catalog.
 */
export function MediaUploader({
  onUploaded,
}: {
  onUploaded: (media: MediaResponseDto) => void;
}) {
  const t = useTranslations("studio.editor");
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mutation = useMutation({
    mutationFn: (file: File) => uploadMedia(file),
    onSuccess: (media) => onUploaded(media),
    onError: () => toast.error(t("uploadFailed")),
  });

  function handleFile(file: File | undefined) {
    if (!file) return;
    const invalid: MediaFileValidationCode | null = validateMediaFile(file);
    if (invalid) {
      toast.error(t(invalid));
      return;
    }
    mutation.mutate(file);
  }

  return (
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
      className={`flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-8 text-center transition-colors ${
        isDragging ? "border-primary bg-accent" : "border-border"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? t("saving") : t("uploadImage")}
      </Button>
    </div>
  );
}