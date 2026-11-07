import { PublicFooter } from "@/components/layout/public-footer";
import { SiteNavbar } from "@/components/layout/navbar/site-navbar";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteNavbar mode="site" />
      <main id="main" tabIndex={-1} className="w-full flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}