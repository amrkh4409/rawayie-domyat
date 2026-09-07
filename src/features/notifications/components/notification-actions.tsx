"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCheck, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { markAllRead, markRead } from "@/lib/api/notifications";
import { isApiError } from "@/lib/api/errors";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function MarkAllReadButton() {
  const t = useTranslations("account.notifications");
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      toast.success(t("markedAll"));
      // Invalidate the shared notification queries so the bell's unread
      // badge clears instantly, then re-run the server component.
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      router.refresh();
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : t("markAllFailed"));
    },
  });

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
      className="gap-2"
    >
      {mutation.isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <CheckCheck className="size-4" aria-hidden />
      )}
      {t("markAllRead")}
    </Button>
  );
}

export function NotificationRowActions({
  id,
  unread,
}: {
  id: string;
  unread: boolean;
}) {
  const t = useTranslations("account.notifications");
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => markRead(id),
    onSuccess: () => {
      toast.success(t("markedRead"));
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      router.refresh();
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : t("markReadFailed"));
    },
  });

  if (!unread) return null;

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
      className="gap-1.5 text-muted-foreground hover:text-primary"
    >
      {mutation.isPending ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
      ) : (
        <Check className="size-3.5" aria-hidden />
      )}
      {t("markRead")}
    </Button>
  );
}