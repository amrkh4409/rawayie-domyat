import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { DeleteMediaDialog } from "./delete-media-dialog";
import { Button } from "@/components/ui/button";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      deleteConfirm: "Delete this file?",
      coverInUseWarning: "This file is used as an article's cover image",
      delete: "Delete",
      uploadFailed: "Upload failed",
      cancel: "Cancel",
    };
    return map[key] ?? key;
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("@/lib/api/media", () => ({ deleteMedia: vi.fn() }));
vi.mock("@/lib/api/errors", () => ({ isApiError: () => false }));

import { toast } from "sonner";
import { deleteMedia } from "@/lib/api/media";

const deleteMediaMock = deleteMedia as ReturnType<typeof vi.fn>;
const toastSuccess = toast.success as ReturnType<typeof vi.fn>;
const toastError = toast.error as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  deleteMediaMock.mockResolvedValue(undefined);
});

describe("DeleteMediaDialog", () => {
  it("renders the §24 cover-cascade warning on open", () => {
    withQuery(
      <DeleteMediaDialog
        mediaId="m_1"
        trigger={<Button type="button">open</Button>}
      />,
    );

    fireEvent.click(screen.getByText("open"));
    expect(screen.getByText("Delete this file?")).toBeTruthy();
    expect(
      screen.getByText("This file is used as an article's cover image"),
    ).toBeTruthy();
  });

  it("deletes the media on confirm and shows success", async () => {
    withQuery(
      <DeleteMediaDialog
        mediaId="m_1"
        trigger={<Button type="button">open</Button>}
      />,
    );

    fireEvent.click(screen.getByText("open"));
    fireEvent.click(screen.getByText("Delete"));

    await waitFor(() => expect(deleteMediaMock).toHaveBeenCalledWith("m_1"));
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledTimes(1));
  });

  it("shows error copy when the delete rejects", async () => {
    deleteMediaMock.mockRejectedValue(new Error("boom"));
    withQuery(
      <DeleteMediaDialog
        mediaId="m_1"
        trigger={<Button type="button">open</Button>}
      />,
    );

    fireEvent.click(screen.getByText("open"));
    fireEvent.click(screen.getByText("Delete"));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Upload failed"));
  });
});
