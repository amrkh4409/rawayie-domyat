"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/empty-state";
import type { MediaResponseDto } from "@/types/api/media";

export function MediaLibraryGrid({
  media,
  onSelect,
  selectable = true,
}: {
  media: MediaResponseDto[];
  onSelect?: (item: MediaResponseDto) => void;
  selectable?: boolean;
}) {
  const t = useTranslations("media");

  if (media.length === 0) return <EmptyState title={t("empty.title")} />;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {media.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={!selectable}
          onClick={() => onSelect?.(item)}
          className={`group overflow-hidden rounded-md border border-border text-start ${
            selectable ? "cursor-pointer hover:ring-2 hover:ring-primary" : ""
          }`}
        >
          <div className="aspect-square bg-muted">
            {/* Always the server-provided url, never a constructed path (§2.1) */}
            <Image
              src={item.url}
              alt={item.alt ?? ""}
              width={200}
              height={200}
              className="size-full object-cover"
            />
          </div>
          <div className="space-y-0.5 p-2 text-xs text-muted-foreground">
            <p className="truncate">{t("uploadedBy", { name: item.uploadedByName })}</p>
            {item.width && item.height ? (
              <p>
                {t("dimensions", { width: item.width, height: item.height })}
              </p>
            ) : null}
          </div>
        </button>
      ))}
    </div>
  );
}
