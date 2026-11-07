import React from "react";
import { SiteNavbar } from "@/components/layout/navbar/site-navbar";

interface StudioShellProps {
  children: React.ReactNode;
}

export function StudioShell({ children }: StudioShellProps) {
  return (
    <div className="min-h-screen w-full bg-background text-foreground selection:bg-primary/20">
      <SiteNavbar mode="studio" />
      <main className="w-full min-w-0 pb-12">{children}</main>
    </div>
  );
}
