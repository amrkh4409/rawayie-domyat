/**
 * Enum mirrors of the backend's Prisma enums (backend contract §2).
 * Keep in sync with RAWAYA_DOMYAT_BACKEND_API_DOCUMENTATION.md — these values
 * arrive as plain strings over the wire and must match exactly.
 */

export const ARTICLE_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "SCHEDULED",
  "ARCHIVED",
  "REJECTED",
] as const;

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export const COMMENT_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SPAM",
] as const;

export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const USER_ROLES = [
  "USER",
  "AUTHOR",
  "EDITOR",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const CONTENT_LOCALES = ["AR", "EN"] as const;

/** Content-locale enum sent to/returned by the backend (uppercase). */
export type Locale = (typeof CONTENT_LOCALES)[number];

export const NOTIFICATION_TYPES = [
  "COMMENT_REPLY",
  "ARTICLE_PUBLISHED",
  "COMMENT_MODERATED",
  "ARTICLE_APPROVED",
  "ARTICLE_REJECTED",
  "COMMENT_REJECTED",
  "SYSTEM",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const PLACE_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export type PlaceStatus = (typeof PLACE_STATUSES)[number];

export const PLACE_MEDIA_TYPES = ["IMAGE", "VIDEO"] as const;

export type PlaceMediaType = (typeof PLACE_MEDIA_TYPES)[number];

export const PLACE_MEDIA_PROVIDERS = [
  "UPLOAD",
  "YOUTUBE",
  "EXTERNAL",
] as const;

export type PlaceMediaProvider = (typeof PLACE_MEDIA_PROVIDERS)[number];

export const PLACE_SORTS = ["newest", "mostViewed", "featured"] as const;

export type PlaceSort = (typeof PLACE_SORTS)[number];
