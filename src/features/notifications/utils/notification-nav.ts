import type { NotificationView } from "@/types/api/notification";

/**
 * §23 — type-switch for notification click navigation.
 *
 * Resolves the target destination for an article or comment notification.
 * Strictly uses payload.slug / payload.articleSlug (never uses article ID).
 * For comment notifications, appends the #comment-${commentId} anchor to the article slug URL.
 */
export function getNotificationHref(
  notification: NotificationView,
): string | null {
  const payload = notification.payload || {};

  // Strictly use article slug (payload.slug or payload.articleSlug), never article ID
  const rawSlug = payload.slug || payload.articleSlug;
  const slug =
    typeof rawSlug === "string" && rawSlug.trim() ? rawSlug.trim() : null;

  if (!slug) return null;

  switch (notification.type) {
    case "ARTICLE_PUBLISHED":
    case "ARTICLE_REJECTED":
    case "ARTICLE_APPROVED": {
      return `/articles/${slug}`;
    }

    case "COMMENT_REPLY":
    case "COMMENT_MODERATED":
    case "COMMENT_REJECTED": {
      const commentId = payload.commentId;
      const anchor =
        typeof commentId === "string" && commentId
          ? `#comment-${commentId}`
          : "";
      return `/articles/${slug}${anchor}`;
    }

    case "SYSTEM":
    default:
      return null;
  }
}
