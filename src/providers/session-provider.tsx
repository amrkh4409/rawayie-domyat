"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";

import { getCurrentUser } from "@/lib/api/auth";
import type { SafeUser } from "@/types/api/user";

interface SessionContextValue {
  user: SafeUser | null;
  isLoading: boolean;
  /** Re-validates the session (e.g. after login/logout mutations). */
  refetch: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  children,
  /**
   * Hydrated server-side by the locale layout (Step 6): the RSC reads the
   * request cookies, calls GET /auth/me once, and hands the result down so
   * authenticated first paints never flash an anonymous shell.
   */
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: SafeUser | null;
}) {
  const router = useRouter();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["session"],
    queryFn: getCurrentUser,
    initialData: initialUser,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const user = data ?? null;

  // Forced-logout: redirect to /login when a previously-authenticated user
  // is suddenly null after a refetch (e.g. banned/deactivated mid-session).
  // The skipRefetch flag prevents the redirect on the very first render.
  const skipRefetch = useRef(true);
  useEffect(() => {
    if (skipRefetch.current) {
      skipRefetch.current = false;
      return;
    }
    if (!isLoading && initialUser && !user) {
      router.push("/login");
    }
  }, [user, isLoading, initialUser, router]);

  return (
    <SessionContext.Provider value={{ user, isLoading, refetch }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return ctx;
}
