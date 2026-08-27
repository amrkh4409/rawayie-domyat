import type { NotificationType } from "./enums";

export interface NotificationView {
  id: string;
  type: NotificationType;
  isRead: boolean;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface UnreadCountResponse {
  count: number;
}

export interface NotificationListParams {
  page?: number;
  limit?: number;
  type?: NotificationType;
  isRead?: boolean;
}
