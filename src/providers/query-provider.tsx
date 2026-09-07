"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";
import { SessionExpiredError } from "@/lib/api/errors";
import { useState, type ReactNode } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => {
    // §10.1 / plan — a failed token rotation means the session is gone
    // everywhere. Route the user back to /login instead of surfacing an
    // uncaught error. `redirected` lives in the client's closure (one per
    // provider mount) so the same expiry redirects only once, and it doesn't
    // leak across mounts or tests.
    let redirected = false;
    return new QueryClient({
      queryCache: new QueryCache({
        onError: (error) => {
          if (error instanceof SessionExpiredError && !redirected) {
            redirected = true;
            router.replace("/login");
          }
        },
      }),
      defaultOptions: {
        queries: {
          staleTime: 60_000,
          retry: 1,
        },
      },
    });
  });

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
