import { getTranslations } from "next-intl/server";

export default async function ProfilePage() {
  const t = await getTranslations("account.profile");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
    </div>
  );
}
