import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { DeleteUserDialog } from "./delete-user-dialog";
import { deleteUser } from "@/lib/api/users";
import { toast } from "sonner";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeAll(() => {
  if (typeof ResizeObserver === "undefined") {
    class RO {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = RO;
  }
  if (typeof Element.prototype.scrollIntoView !== "function") {
    Element.prototype.scrollIntoView = () => {};
  }
});

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      delete: "Delete user",
      deleteConfirm: "This user will be permanently deleted. Are you sure?",
      deleteWarning: "This action cannot be undone",
    };
    return map[key] ?? key;
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("@/lib/api/users", () => ({ deleteUser: vi.fn() }));

const routerMocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => routerMocks,
}));

const deleteUserMock = deleteUser as ReturnType<typeof vi.fn>;
const pushMock = routerMocks.push;
const toastSuccessMock = toast.success as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  deleteUserMock.mockResolvedValue(undefined);
});

describe("DeleteUserDialog", () => {
  it("renders nothing for a non-super-admin viewer (§7.1)", () => {
    withQuery(<DeleteUserDialog userId="u_1" viewerRole="ADMIN" />);
    expect(screen.queryByRole("button", { name: "Delete user" })).toBeNull();
  });

  it("renders the trigger for a super admin", () => {
    withQuery(<DeleteUserDialog userId="u_1" viewerRole="SUPER_ADMIN" />);
    expect(screen.getByRole("button", { name: "Delete user" })).toBeTruthy();
  });

  it("shows the irreversibility warning in the dialog", () => {
    withQuery(<DeleteUserDialog userId="u_1" viewerRole="SUPER_ADMIN" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(
        "This user will be permanently deleted. Are you sure?",
      ),
    ).toBeTruthy();
    expect(
      within(dialog).getByText("This action cannot be undone"),
    ).toBeTruthy();
  });

  it("deletes then redirects back to the list on success", async () => {
    withQuery(<DeleteUserDialog userId="u_1" viewerRole="SUPER_ADMIN" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete user" }));

    await vi.waitFor(() =>
      expect(deleteUserMock).toHaveBeenCalledWith("u_1"),
    );
    await vi.waitFor(() =>
      expect(pushMock).toHaveBeenCalledWith("/admin/users"),
    );
    expect(toastSuccessMock).toHaveBeenCalledWith("Delete user");
  });
});