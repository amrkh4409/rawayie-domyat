"use client";

import * as React from "react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteMedia } from "@/lib/api/media";
import { isApiError } from "@/lib/api/errors";

/**
 * Destructive delete with the §24 cover-cascade warning. Deleting a media item
 * that is an article's cover SetNulls coverImageId on the backend silently —
 * there is NO endpoint that reports whether a file is actually in use, so the
 * warning is generic (always shown), not usage-verified. Same class of gap as
 * §39.15 — callers should keep cover uploads separate from library deletion.
 */
export function DeleteMediaDialog({
  mediaId,
  trigger,
}: {
  mediaId: string;
  trigger: React.ReactElement<React.ComponentProps<"button">>;
}) {
  const t = useTranslations("media");
  const ct = useTranslations("common.actions");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => deleteMedia(mediaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success(t("delete"));
      setOpen(false);
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : t("uploadFailed"));
    },
  });

  const triggerWithClick = React.cloneElement(trigger, {
    type: "button",
    onClick: () => setOpen(true),
  });

  return (
    <>
      {triggerWithClick}
      <Dialog
        open={open}
        onOpenChange={(o) => !mutation.isPending && setOpen(o)}
      >
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="text-start">
            <DialogTitle className="font-heading text-lg font-bold text-destructive">
              {t("deleteConfirm")}
            </DialogTitle>
            {/* Generic warning, not usage-verified — no backend endpoint confirms
                actual cover-image usage (a gap, same class as §39.15) */}
            <DialogDescription>{t("coverInUseWarning")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => setOpen(false)}
            >
              {ct("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

