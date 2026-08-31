import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ModerationQueueTable } from "./moderation-queue-table";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

const mockQueue = vi.hoisted(() => vi.fn());
const mockApprove = vi.hoisted(() => vi.fn());
const mockReject = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/comments", () => ({
  getModerationQueue: (params: unknown) => mockQueue(params),
  approveComment: (id: string) => mockApprove(id),
  rejectComment: (id: string, opts: unknown) => mockReject(id, opts),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const queueItem = {
  id: "c1",
  content: "Great article!",
  status: "PENDING",
  author: { id: "u1", name: "Samir", avatarUrl: null },
  articleId: "a1",
  parentId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
  moderatedById: null,
  moderatedAt: null,
  article: { id: "a1", slug: "great-article", title: "A Great Article" },
};

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("ModerationQueueTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQueue.mockResolvedValue({ items: [queueItem], total: 1, page: 1, limit: 20 });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the queued comment, article link and author", async () => {
    renderWithClient(<ModerationQueueTable />);

    expect(await screen.findByText("Great article!")).toBeTruthy();
    const link = screen.getByRole("link", { name: "A Great Article" });
    expect(link.getAttribute("href")).toBe("/articles/great-article");
    expect(screen.getByText("Samir")).toBeTruthy();
  });

  it("approves by calling approveComment with the comment id", async () => {
    renderWithClient(<ModerationQueueTable />);
    await screen.findByText("Great article!");

    fireEvent.click(screen.getByRole("button", { name: "approve" }));
    await act(async () => {});
    expect(mockApprove).toHaveBeenCalledWith("c1");
  });

  it("opens the reject dialog and rejects as spam when the checkbox is ticked", async () => {
    renderWithClient(<ModerationQueueTable />);
    await screen.findByText("Great article!");

    fireEvent.click(screen.getByRole("button", { name: "reject" }));

    const dialog = screen.getByRole("dialog");
    const textarea = within(dialog).getByPlaceholderText("reasonOptional");
    fireEvent.change(textarea, { target: { value: "Duplicate" } });
    fireEvent.click(within(dialog).getByRole("checkbox"));

    fireEvent.click(within(dialog).getByRole("button", { name: "reject" }));
    await act(async () => {});
    expect(mockReject).toHaveBeenCalledWith("c1", {
      reason: "Duplicate",
      markAsSpam: true,
    });
  });

  it("rejects without spam when the checkbox is left unchecked", async () => {
    renderWithClient(<ModerationQueueTable />);
    await screen.findByText("Great article!");

    fireEvent.click(screen.getByRole("button", { name: "reject" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "reject" }));
    await act(async () => {});
    expect(mockReject).toHaveBeenCalledWith("c1", { reason: undefined, markAsSpam: false });
  });

  it("shows EmptyState when the queue is empty", async () => {
    mockQueue.mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });
    renderWithClient(<ModerationQueueTable />);
    expect(await screen.findByText("queueEmpty")).toBeTruthy();
  });
});
