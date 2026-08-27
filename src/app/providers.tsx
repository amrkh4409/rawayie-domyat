"use client";

import type { ReactNode } from "react";

import { QueryProvider } from "@/providers/query-provider";
import { SessionProvider } from "@/providers/session-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import type { SafeUser } from "@/types/api/user";

export function AppProviders({
  children,
  initialUser,
}: {
  children: ReactNode;
  /** Server-hydrated session (locale layout → Step 6); null while anonymous. */
  initialUser?: SafeUser | null;
}) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <SessionProvider initialUser={initialUser}>{children}</SessionProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
