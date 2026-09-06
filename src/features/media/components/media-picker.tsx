"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { getMedia } from "@/lib/api/media";
import { MediaLibraryGrid } from "./media-library-grid";
import { MediaUploader } from "./media-uploader";
import type { MediaResponseDto } from "@/types/api/media";

/**
 * Browse-existing picker deferred from M6. Two modes: browse the media library
 * (selectable grid) or upload a fresh file (reuses MediaUploader) — both
 * resolve to a single `media` via `onSelect`, then close. Unlike /admin/media
 * (Step 6), the grid is `selectable` here so items are clickable; in that plain
 * admin browse view clicking is a no-op because `selectable` is off.
 *
 * Pagination is page-state driven (local `page`), NOT URL-driven like the
 * shared `Pagination` — this is an embedded dialog, so navigating must never
 * push ?page= to the browser URL and eject the user out of the picker.
 */
export function MediaPicker({
  onSelect,
  trigger,
}: {
  onSelect: (media: MediaResponseDto) => void;
  trigger: React.ReactNode;
}) {
  const t = useTranslations("media");
  const pt = useTranslations("common.pagination");
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data } = useQuery({
    queryKey: ["media", "picker", page],
    queryFn: () => getMedia({ page, limit: 12 }),
    enabled: open,
  });

  function handleSelect(item: MediaResponseDto) {
    onSelect(item);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("pickerTitle")}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="browse">
          <TabsList>
            <TabsTrigger value="browse">{t("pickerBrowse")}</TabsTrigger>
            <TabsTrigger value="upload">{t("pickerUpload")}</TabsTrigger>
          </TabsList>
          <TabsContent value="browse" className="space-y-4">
            {data && (
              <>
                <MediaLibraryGrid
                  media={data.items}
                  onSelect={handleSelect}
                  selectable
                />
                {data.totalPages && data.totalPages > 1 && (
                  <nav
                    className="flex items-center justify-center gap-2 py-4"
                    aria-label={pt("label")}
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={data.page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      aria-label={pt("previous")}
                    >
                      <ChevronLeft className="rtl:rotate-180" />
                    </Button>
                    <span className="px-2 text-sm text-muted-foreground">
                      {pt("pageOf", { page: data.page, total: data.totalPages })}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={data.page >= data.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      aria-label={pt("next")}
                    >
                      <ChevronRight className="rtl:rotate-180" />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </TabsContent>
          <TabsContent value="upload">
            <MediaUploader onUploaded={handleSelect} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
