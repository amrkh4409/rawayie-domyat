import { getTranslations } from "next-intl/server";

import { SecurityPanel } from "@/features/profile/components/security-panel";

export async function generateMetadata() {
  const t = await getTranslations("account.security");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function SecurityPage() {
  const t = await getTranslations("account.security");
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {t("title")}
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>
      <SecurityPanel />
    </div>
  );
}