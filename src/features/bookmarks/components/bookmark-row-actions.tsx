"use client";

import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { removeBookmark } from "@/lib/api/bookmarks";
import { isApiError } from "@/lib/api/errors";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function BookmarkRowActions({ bookmarkId }: { bookmarkId: string }) {
  const t = useTranslations("account.bookmarks");
  const ct = useTranslations("common.actions");
  const router = useRouter();

  const removeMutation = useMutation({
    mutationFn: () => removeBookmark(bookmarkId),
    onSuccess: () => {
      toast.success(t("removed"));
      // Re-run the server component so the list + pagination totals update.
      router.refresh();
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : t("removeFailed"));
    },
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("remove")}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("removeConfirm")}</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{ct("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => removeMutation.mutate()}>
            {t("remove")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}