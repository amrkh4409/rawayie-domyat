"use client";

import { useQuery } from "@tanstack/react-query";
import { getUnreadCount } from "@/lib/api/notifications";
import { useSession } from "@/providers/session-provider";

/**
 * §23 — single source of truth for the unread-notification count.
 * Three layout components (UserMenu, ProfileHeader, AccountAside) previously
 * duplicated this query inline. This hook consolidates them and enforces the
 * agreed-upon polling discipline:
 *   • refetchOnWindowFocus — catches new notifications when the tab regains focus
 *   • refetchInterval 60 s — conservative ceiling (no realtime backend support, §39.11)
 *   • staleTime 30 s — avoids redundant refetch on rapid tab switches
 *   • retry false — 401 on expired session would otherwise cause 3 retries
 */
export function useUnreadCount() {
  const { user } = useSession();

  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: getUnreadCount,
    enabled: Boolean(user),
    select: (data) => data.count,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: false,
  });
}
