import { redirect } from "@/i18n/navigation";

interface PlacesPageProps {
  params: Promise<{ locale: string }>;
}

export default async function PlacesPage({ params }: PlacesPageProps) {
  const { locale } = await params;
  redirect({ href: "/map", locale });
}
