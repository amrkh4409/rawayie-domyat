import type { CommentStatus } from "./enums";

export interface CommentAuthorRef {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface CommentNode {
  id: string;
  content: string;
  status: CommentStatus;
  author: CommentAuthorRef;
  articleId: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  /** only present on thread endpoint */
  replies?: CommentNode[];
}

export interface CreateCommentBody {
  content: string;
  parentId?: string;
}

export interface UpdateCommentBody {
  content: string;
}

export interface ModerationQueueItem extends CommentNode {
  moderatedById: string | null;
  moderatedAt: string | null;
  article: { id: string; slug: string; title: string | null };
}

/**
 * Single-comment responses (create/update/approve/reject) return this shape —
 * no `replies` field, unlike the thread endpoint's CommentNode.
 */
export type CommentView = CommentNode;
