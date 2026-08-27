import { getTranslations } from "next-intl/server";
import { VerifyEmailHandler } from "@/features/auth/components/verify-email-handler";

export default async function VerifyEmailPage() {
  const t = await getTranslations("auth.verifyEmail");
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-bold text-center">{t("title")}</h1>
        <VerifyEmailHandler />
      </div>
    </div>
  );
}
