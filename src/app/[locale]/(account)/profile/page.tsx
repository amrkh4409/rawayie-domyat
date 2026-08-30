import { getTranslations } from "next-intl/server";

import { ProfileScreen } from "@/features/profile/components/profile-screen";

export async function generateMetadata() {
  const t = await getTranslations("account.profile");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function ProfilePage() {
  // Breadcrumb-separated tab navigation handled client-side inside the
  // screen; the (account) layout already gates this route behind a session.
  return <ProfileScreen />;
}