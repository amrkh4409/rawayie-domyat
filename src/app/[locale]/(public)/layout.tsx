import { getServerSession } from "@/lib/auth/session";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";

/**
 * §18 — the public shell. Header knows the session (guest may log in from
 * any public page); footer is static. Homepage data lives in its page.
 */
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerSession();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader user={user} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}