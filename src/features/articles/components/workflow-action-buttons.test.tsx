import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WorkflowActionButtons } from "./workflow-action-buttons";
import { ApiError } from "@/lib/api/errors";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockPublish = vi.hoisted(() => vi.fn());
const mockReject = vi.hoisted(() => vi.fn());
const mockArchive = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/articles", () => ({
  publishArticle: (id: string) => mockPublish(id),
  rejectArticle: (id: string, reason: string) => mockReject(id, reason),
  archiveArticle: (id: string) => mockArchive(id),
  updateArticle: (id: string, body: unknown) => mockUpdate(id, body),
}));

import { toast } from "sonner";

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("WorkflowActionButtons", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("PENDING_REVIEW shows Publish and Reject, never Archive", () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PENDING_REVIEW" isFeatured={false} />,
    );

    expect(screen.getByRole("button", { name: "publish" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "reject" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "archive" })).toBeNull();
  });

  it("PUBLISHED shows Archive only", () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PUBLISHED" isFeatured={false} />,
    );

    expect(screen.getByRole("button", { name: "archive" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "publish" })).toBeNull();
    expect(screen.queryByRole("button", { name: "reject" })).toBeNull();
  });

  it("calls publishArticle on Publish", async () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PENDING_REVIEW" isFeatured={false} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "publish" }));
    });
    expect(mockPublish).toHaveBeenCalledWith("a1");
  });

  it("calls archiveArticle on Archive", async () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PUBLISHED" isFeatured={false} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "archive" }));
    });
    expect(mockArchive).toHaveBeenCalledWith("a1");
  });

  it("reject dialog blocks submission until a reason is typed", async () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PENDING_REVIEW" isFeatured={false} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "reject" }));

    const dialog = screen.getByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "reject" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(within(dialog).getByText("rejectPrivateNote")).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("rejectReason"), {
      target: { value: "Duplicate story" },
    });
    expect(confirm.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(confirm);
    });
    expect(mockReject).toHaveBeenCalledWith("a1", "Duplicate story");
  });

  it("toggles isFeatured via updateArticle", async () => {
    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PUBLISHED" isFeatured={false} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("switch"));
    });
    expect(mockUpdate).toHaveBeenCalledWith("a1", { isFeatured: true });
  });

  it("surfaces backend 409 messages verbatim via toast.error", async () => {
    mockPublish.mockRejectedValueOnce(new ApiError({ statusCode: 409, message: "already published" }));

    renderWithClient(
      <WorkflowActionButtons articleId="a1" status="PENDING_REVIEW" isFeatured={false} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "publish" }));
    });
    await act(async () => {});

    expect(toast.error).toHaveBeenCalledWith("already published");
  });
});