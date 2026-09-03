import type { CommentNode } from "@/types/api/comment";
import type { UserRole } from "@/types/api/enums";

const EDIT_WINDOW_MS = 15 * 60 * 1000;

export function canEditComment(
  comment: CommentNode,
  viewerId: string | undefined,
): boolean {
  if (!viewerId || comment.author.id !== viewerId) return false;
  if (comment.deletedAt) return false;

  if (comment.status === "PENDING") return true;
  if (comment.status === "APPROVED") {
    const createdAt = new Date(comment.createdAt).getTime();
    return Date.now() - createdAt < EDIT_WINDOW_MS;
  }
  return false; // REJECTED/SPAM — never editable, per §21
}

export function canDeleteComment(
  comment: CommentNode,
  viewerId: string | undefined,
  role: UserRole | undefined,
): boolean {
  if (comment.deletedAt) return false;
  if (viewerId && comment.author.id === viewerId) return true;
  return role === "EDITOR" || role === "ADMIN" || role === "SUPER_ADMIN";
}
