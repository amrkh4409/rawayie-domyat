import { headers } from "next/headers";
import { requireSession } from "@/lib/auth/require-role";
import { SiteNavbar } from "@/components/layout/navbar/site-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { AccountAside } from "@/features/account/components/account-aside";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-pathname") ?? "/";
  await requireSession(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Navbar inside profile / account routes */}
      <SiteNavbar mode="site" />

      <div className="flex-1 w-full overflow-x-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-8">
          <div className="grid gap-6 lg:gap-8 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
            <aside className="w-full min-w-0 lg:sticky lg:top-24 lg:self-start">
              <AccountAside />
            </aside>
            <main className="min-w-0">{children}</main>
          </div>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}