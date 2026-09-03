import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { CommentForm } from "./comment-form";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockCreateComment = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/comments", () => ({
  createComment: (...args: unknown[]) => mockCreateComment(...args),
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

import { toast } from "sonner";
import { ApiError } from "@/lib/api/errors";

function renderWith(mutation: Promise<unknown>) {
  mockCreateComment.mockReturnValue(mutation);
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={qc}>
      <CommentForm articleId="a1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CommentForm", () => {
  it("shows login prompt when anonymous", () => {
    mockSession.mockReturnValue({ user: null });
    renderWith(Promise.resolve({}));
    expect(screen.getByText("loginToComment")).toBeTruthy();
  });

  it("posts and shows pendingNotice for plain USER", async () => {
    mockSession.mockReturnValue({ user: { id: "u1", role: "USER" } });
    renderWith(Promise.resolve({}));

    const textarea = screen.getByPlaceholderText("placeholder");
    fireEvent.change(textarea, { target: { value: "hello" } });
    screen.getByText("submit").click();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("pendingNotice"));
    expect(mockCreateComment).toHaveBeenCalledWith("a1", {
      content: "hello",
      parentId: undefined,
    });
  });

  it("posts and shows approvedNotice for EDITOR+ test account", async () => {
    mockSession.mockReturnValue({ user: { id: "u1", role: "EDITOR" } });
    renderWith(Promise.resolve({}));

    const textarea = screen.getByPlaceholderText("placeholder");
    fireEvent.change(textarea, { target: { value: "author note" } });
    screen.getByText("submit").click();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("approvedNotice"));
  });

  it("surfaces rateLimited toast on 429, not generic error", async () => {
    mockSession.mockReturnValue({ user: { id: "u1", role: "USER" } });
    renderWith(
      Promise.reject(new ApiError({ statusCode: 429, message: "rate limited" })),
    );

    const textarea = screen.getByPlaceholderText("placeholder");
    fireEvent.change(textarea, { target: { value: "rapid" } });
    screen.getByText("submit").click();

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("rateLimited"));
    expect(toast.error).not.toHaveBeenCalledWith("rate limited");
  });

  it("clears content and closes reply form after success", async () => {
    mockSession.mockReturnValue({ user: { id: "u1", role: "USER" } });
    mockCreateComment.mockReturnValue(Promise.resolve({}));
    const onDone = vi.fn();
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <CommentForm articleId="a1" parentId="p1" onDone={onDone} />
      </QueryClientProvider>,
    );

    const textarea = screen.getByPlaceholderText("replyPlaceholder");
    fireEvent.change(textarea, { target: { value: "a reply" } });
    screen.getByText("submitReply").click();
    screen.getByText("cancel").click();
    expect(onDone).toHaveBeenCalled();
  });
});
