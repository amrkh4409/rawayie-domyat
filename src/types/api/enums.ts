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
