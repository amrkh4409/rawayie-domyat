import { headers } from "next/headers";
import { requireSession } from "@/lib/auth/require-role";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-pathname") ?? "/";
  await requireSession(pathname);
  return <div className="mx-auto max-w-4xl py-8">{children}</div>;
}
