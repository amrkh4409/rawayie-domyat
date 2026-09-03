import { describe, expect, it, vi } from "vitest";

import { canDeleteComment, canEditComment } from "./edit-window";
import type { CommentNode } from "@/types/api/comment";

function makeComment(overrides: Partial<CommentNode> = {}): CommentNode {
  return {
    id: "c1",
    content: "hello",
    status: "APPROVED",
    author: { id: "author-1", name: "A", avatarUrl: null },
    articleId: "a1",
    parentId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    deletedAt: null,
    ...overrides,
  };
}

describe("edit-window", () => {
  it("PENDING comment owned by viewer is editable regardless of age", () => {
    const old = makeComment({
      status: "PENDING",
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5h old
    });
    expect(canEditComment(old, "author-1")).toBe(true);
  });

  it("APPROVED comment 20 minutes old is not editable", () => {
    const stale = makeComment({
      status: "APPROVED",
      createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    });
    // Freeze now so the age check is deterministic relative to createdAt
    vi.useFakeTimers();
    vi.setSystemTime(Date.now());
    expect(canEditComment(stale, "author-1")).toBe(false);
    vi.useRealTimers();
  });

  it("REJECTED comment is never editable even if fresh", () => {
    const fresh = makeComment({
      status: "REJECTED",
      createdAt: new Date().toISOString(),
    });
    expect(canEditComment(fresh, "author-1")).toBe(false);
  });

  it("APPROVED comment within window IS editable by owner", () => {
    const fresh = makeComment({
      status: "APPROVED",
      createdAt: new Date(Date.now() - 1 * 60 * 1000).toISOString(), // 1min old
    });
    expect(canEditComment(fresh, "author-1")).toBe(true);
  });
});

describe("canDeleteComment", () => {
  const viewerId = "author-1";

  it("owner can delete their own comment", () => {
    expect(canDeleteComment(makeComment(), viewerId, undefined)).toBe(true);
  });

  it("moderator roles can delete others' comments", () => {
    expect(canDeleteComment(makeComment(), undefined, "EDITOR")).toBe(true);
    expect(canDeleteComment(makeComment(), undefined, "ADMIN")).toBe(true);
    expect(canDeleteComment(makeComment(), undefined, "SUPER_ADMIN")).toBe(true);
  });

  it("plain user cannot delete another user's comment", () => {
    expect(canDeleteComment(makeComment(), undefined, "USER")).toBe(false);
    expect(canDeleteComment(makeComment(), "other", "USER")).toBe(false);
  });

  it("already-deleted comment cannot be deleted again", () => {
    expect(
      canDeleteComment(makeComment({ deletedAt: new Date().toISOString() }), viewerId, undefined),
    ).toBe(false);
  });
});
