import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { CommentNode } from "./comment-node";
import type { CommentNode as CommentNodeType } from "@/types/api/comment";
import type { UserRole } from "@/types/api/enums";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("@/lib/utils/format-date", () => ({
  formatDate: () => "formatted",
}));

vi.mock("@/lib/api/comments", () => ({
  updateComment: vi.fn(),
  deleteComment: vi.fn(),
}));

const mockSession = vi.hoisted(() => vi.fn());
vi.mock("@/providers/session-provider", () => ({
  useSession: () => mockSession(),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

function makeComment(overrides: Partial<CommentNodeType> = {}): CommentNodeType {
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

function renderWith(user: { id: string; role: UserRole } | null, comment: CommentNodeType) {
  mockSession.mockReturnValue({ user });
  const qc = new QueryClient();
  render(
    <QueryClientProvider client={qc}>
      <CommentNode comment={comment} articleId="a1" />
    </QueryClientProvider>,
  );
}

describe("CommentNode", () => {
  it("renders [deleted] placeholder for deleted parent but still renders live nested reply", () => {
    const comment = makeComment({
      deletedAt: new Date().toISOString(),
      replies: [
        makeComment({ id: "r1", content: "live reply", parentId: "c1" }),
      ],
    });
    renderWith({ id: "u1", role: "USER" }, comment);

    expect(screen.getByText("deleted")).toBeTruthy();
    expect(screen.getByText("live reply")).toBeTruthy();
  });

  it("never shows edit/delete buttons for a comment you do not own as a plain user", () => {
    const comment = makeComment({ author: { id: "someone-else", name: "B", avatarUrl: null } });
    renderWith({ id: "u1", role: "USER" }, comment);

    expect(screen.queryByText("edit")).toBeNull();
    expect(screen.queryByText("delete")).toBeNull();
    // Reply still available to a signed-in plain user (they may reply anywhere)
    expect(screen.getByText("reply")).toBeTruthy();
  });

  it("shows edit+delete for your own comment as plain user", () => {
    const comment = makeComment({ author: { id: "u1", name: "A", avatarUrl: null } });
    renderWith({ id: "u1", role: "USER" }, comment);

    expect(screen.getByText("edit")).toBeTruthy();
    expect(screen.getByText("delete")).toBeTruthy();
  });

  it("shows delete (but not edit) for a comment owned by someone else when role is EDITOR", () => {
    const comment = makeComment({ author: { id: "someone-else", name: "B", avatarUrl: null } });
    renderWith({ id: "u1", role: "EDITOR" }, comment);

    expect(screen.getByText("delete")).toBeTruthy();
    expect(screen.queryByText("edit")).toBeNull();
  });

  it("shows no actions at all for anonymous viewer", () => {
    const comment = makeComment();
    renderWith(null, comment);

    expect(screen.queryByText("edit")).toBeNull();
    expect(screen.queryByText("delete")).toBeNull();
    expect(screen.queryByText("reply")).toBeNull();
  });

  it("allows collapsing and expanding replies with reply count", () => {
    const comment = makeComment({
      replies: [
        makeComment({ id: "r1", content: "reply number 1", parentId: "c1" }),
      ],
    });
    renderWith({ id: "u1", role: "USER" }, comment);

    // Visible initially
    expect(screen.getByText("reply number 1")).toBeTruthy();
    // Toggle button shows hideReplies
    const toggleBtn = screen.getByText("hideReplies");
    fireEvent.click(toggleBtn);

    // After clicking, replies are hidden and button shows showReplies
    expect(screen.queryByText("reply number 1")).toBeNull();
    expect(screen.getByText("showReplies")).toBeTruthy();

    // Click again to reopen
    fireEvent.click(screen.getByText("showReplies"));
    expect(screen.getByText("reply number 1")).toBeTruthy();
  });
});
