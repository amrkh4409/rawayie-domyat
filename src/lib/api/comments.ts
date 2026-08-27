import { apiFetch } from "@/lib/api/client";
import { normalizeList } from "@/lib/api/normalize";
import type {
  NormalizedList,
  PaginatedStyleA,
} from "@/types/api/envelopes";
import type {
  CommentNode,
  CommentView,
  CreateCommentBody,
  ModerationQueueItem,
  UpdateCommentBody,
} from "@/types/api/comment";

/**
 * Bare array, no pagination meta (§39.10) — thread renders in full;
 * total/totalPages stay undefined in the normalized shape.
 */
export async function getArticleComments(
  articleId: string,
): Promise<NormalizedList<CommentNode>> {
  const items = await apiFetch<CommentNode[]>(
    `/articles/${articleId}/comments`,
  );

  return normalizeList(items);
}

export function createComment(articleId: string, body: CreateCommentBody) {
  return apiFetch<CommentView>(`/articles/${articleId}/comments`, {
    method: "POST",
    body,
  });
}

export function updateComment(id: string, body: UpdateCommentBody) {
  return apiFetch<CommentView>(`/comments/${id}`, { method: "PATCH", body });
}

/** Soft delete (owner or Editor+). */
export function deleteComment(id: string) {
  return apiFetch<void>(`/comments/${id}`, { method: "DELETE" });
}

export async function getModerationQueue(
  params: { page?: number; limit?: number } = {},
): Promise<NormalizedList<ModerationQueueItem>> {
  const page = await apiFetch<PaginatedStyleA<ModerationQueueItem>>(
    "/comments/moderation-queue",
    { query: params },
  );

  return normalizeList(page);
}

export function approveComment(id: string) {
  return apiFetch<CommentView>(`/comments/${id}/approve`, {
    method: "PATCH",
  });
}

/** reason is validated (≤500) but never persisted (§14). */
export function rejectComment(id: string, options: { reason?: string; markAsSpam?: boolean } = {}) {
  return apiFetch<CommentView>(`/comments/${id}/reject`, {
    method: "PATCH",
    body: { reason: options.reason, markAsSpam: options.markAsSpam ?? false },
  });
}
