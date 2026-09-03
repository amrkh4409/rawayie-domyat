import { redirect } from "@/i18n/navigation";

export default async function BookmarksRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/profile/bookmarks", locale });
}
