import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type { NormalizedList, PaginatedStyleA } from "@/types/api/envelopes";
import type {
  NotificationListParams,
  NotificationView,
  UnreadCountResponse,
} from "@/types/api/notification";

export async function getNotifications(
  params: NotificationListParams = {},
): Promise<NormalizedList<NotificationView>> {
  // Style A carries unreadCount in meta when present.
  const page = await apiFetch<PaginatedStyleA<NotificationView>>(
    "/notifications",
    { query: params as Record<string, string | number | boolean | undefined> },
  );

  return normalizeList(page);
}

export function getUnreadCount() {
  return apiFetch<UnreadCountResponse>("/notifications/unread-count");
}

/** Returns the number of notifications marked read. */
export function markAllRead() {
  return apiFetch<UnreadCountResponse>("/notifications/read-all", {
    method: "PATCH",
  });
}

export function markRead(id: string) {
  return apiFetch<NotificationView>(`/notifications/${id}/read`, {
    method: "PATCH",
  });
}
