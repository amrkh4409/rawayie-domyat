import { describe, expect, it } from "vitest";
import { getNotificationHref } from "./notification-nav";
import type { NotificationView } from "@/types/api/notification";

describe("getNotificationHref", () => {
  it("resolves slug for ARTICLE_PUBLISHED", () => {
    const notif: NotificationView = {
      id: "n1",
      type: "ARTICLE_PUBLISHED",
      isRead: false,
      payload: { slug: "furniture-in-domyat" },
      createdAt: new Date().toISOString(),
    };
    expect(getNotificationHref(notif)).toBe("/articles/furniture-in-domyat");
  });

  it("resolves slug with commentId anchor for COMMENT_REPLY", () => {
    const notif: NotificationView = {
      id: "n2",
      type: "COMMENT_REPLY",
      isRead: false,
      payload: { slug: "ras-el-bar", commentId: "comm-42" },
      createdAt: new Date().toISOString(),
    };
    expect(getNotificationHref(notif)).toBe("/articles/ras-el-bar#comment-comm-42");
  });

  it("supports articleSlug fallback when slug is named articleSlug", () => {
    const notif: NotificationView = {
      id: "n3",
      type: "COMMENT_MODERATED",
      isRead: false,
      payload: { articleSlug: "sweets-history", commentId: "comm-9" },
      createdAt: new Date().toISOString(),
    };
    expect(getNotificationHref(notif)).toBe("/articles/sweets-history#comment-comm-9");
  });

  it("returns null when slug is absent even if articleId is provided (strictly uses slug, not id)", () => {
    const notif: NotificationView = {
      id: "n4",
      type: "COMMENT_REPLY",
      isRead: false,
      payload: { articleId: "art-uuid-123", commentId: "comm-1" },
      createdAt: new Date().toISOString(),
    };
    expect(getNotificationHref(notif)).toBeNull();
  });

  it("returns null for SYSTEM notifications", () => {
    const notif: NotificationView = {
      id: "n5",
      type: "SYSTEM",
      isRead: true,
      payload: {},
      createdAt: new Date().toISOString(),
    };
    expect(getNotificationHref(notif)).toBeNull();
  });
});
