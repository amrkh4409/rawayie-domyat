import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { WorkflowStatusStepper } from "./workflow-status-stepper";
import { ApiError } from "@/lib/api/errors";
import type { ArticleStatus } from "@/types/api/enums";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => {
    const prefix = namespace.split(".").pop() ?? "";
    return (key: string) => (prefix === "editor" ? key : `${prefix}.${key}`);
  },
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const mockRefresh = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

const mockSubmitArticle = vi.fn();

vi.mock("@/lib/api/articles", () => ({
  submitArticle: (id: string) => mockSubmitArticle(id),
}));

import { toast as realToast } from "sonner";

const toastError = realToast.error as ReturnType<typeof vi.fn>;
const toastSuccess = realToast.success as ReturnType<typeof vi.fn>;

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.confirm = vi.fn(() => true);
});

const STATUSES: ArticleStatus[] = [
  "DRAFT",
  "PENDING_REVIEW",
  "REJECTED",
  "PUBLISHED",
  "ARCHIVED",
  "SCHEDULED",
];

const LABEL_KEYS: Record<ArticleStatus, string> = {
    DRAFT: "workflow.canSubmit",
    PENDING_REVIEW: "workflow.pendingReview",
    REJECTED: "workflow.rejected",
    PUBLISHED: "workflow.published",
    ARCHIVED: "workflow.archived",
    SCHEDULED: "workflow.scheduled",
  };

describe("WorkflowStatusStepper", () => {
  it("shows exactly one role-valid action: Submit on DRAFT, none otherwise", () => {
    for (const status of STATUSES) {
      const { unmount } = withQuery(
        <WorkflowStatusStepper articleId="a1" status={status} />,
      );
      const submit = screen.queryByRole("button", { name: "submit" });
      if (status === "DRAFT") {
        expect(submit).toBeTruthy();
      } else {
        expect(submit).toBeNull();
      }
      if (status === "SCHEDULED") {
        // scheduling is an editorial transition — author scope renders nothing
        expect(screen.queryByText(LABEL_KEYS[status])).toBeNull();
      } else {
        expect(screen.getByText(LABEL_KEYS[status])).toBeTruthy();
      }
      unmount();
    }
  });

  it("is blocked when the user rejects the confirm dialog", () => {
    (globalThis.confirm as unknown as ReturnType<typeof vi.fn>).mockReturnValue(false);
    withQuery(<WorkflowStatusStepper articleId="a1" status="DRAFT" />);

    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    expect(mockSubmitArticle).not.toHaveBeenCalled();
  });

  it("submits on confirm and reports success + invalidates the mine query", async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries").mockResolvedValue();

    mockSubmitArticle.mockResolvedValue({
      id: "a1",
      status: "PENDING_REVIEW",
      translations: [],
    });

    render(
      <QueryClientProvider client={client}>
        <WorkflowStatusStepper articleId="a1" status="DRAFT" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => {
      expect(mockSubmitArticle).toHaveBeenCalledWith("a1");
      expect(toastSuccess).toHaveBeenCalledWith("submitted");
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ["articles", "mine", "a1"],
      });
    });
  });

  it("surfaces the backend 409 message verbatim (§27)", async () => {
    mockSubmitArticle.mockRejectedValue(
      new ApiError({
        statusCode: 409,
        message: "Cannot submit an article in DRAFT status",
      }),
    );

    withQuery(<WorkflowStatusStepper articleId="a1" status="DRAFT" />);
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Cannot submit an article in DRAFT status",
      );
    });
  });

  it("falls back to a generic message for non-API errors", async () => {
    mockSubmitArticle.mockRejectedValue(new Error("boom"));

    withQuery(<WorkflowStatusStepper articleId="a1" status="DRAFT" />);
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("errors.generic");
    });
  });
});