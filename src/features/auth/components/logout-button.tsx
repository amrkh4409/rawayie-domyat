"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { logout } from "@/lib/api/auth";
import { useSession } from "@/providers/session-provider";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const t = useTranslations("common.nav");
  const router = useRouter();
  const { refetch } = useSession();

  const mutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      refetch();
      router.push("/");
    },
  });

  return (
    <Button
      variant="ghost"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      loading={mutation.isPending}
    >
      {t("logout")}
    </Button>
  );
}
