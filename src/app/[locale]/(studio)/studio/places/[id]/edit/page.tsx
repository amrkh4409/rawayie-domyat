"use client";

import { use, useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { StudioShell } from "@/features/studio/components/studio-shell";
import { Compass } from "lucide-react";
import { useTranslations } from "next-intl";

export default function EditPlacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations("studio.places");

  useEffect(() => {
    router.replace(`/map?action=edit&placeId=${id}&from=studio`);
  }, [id, router]);

  return (
    <StudioShell>
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 text-muted-foreground">
        <Compass className="size-8 text-primary animate-spin" />
        <p className="text-sm font-bold text-foreground">{t("loading") || "جاري التحويل إلى الخريطة..."}</p>
      </div>
    </StudioShell>
  );
}
