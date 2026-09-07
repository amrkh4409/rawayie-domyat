import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { BanToggleDialog } from "./ban-toggle-dialog";
import { toggleUserBan } from "@/lib/api/users";
import { ApiError } from "@/lib/api/errors";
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
      ban: "Ban",
      unban: "Unban",
      banConfirm: "Ban user?",
      unbanConfirm: "Unban user?",
      cannotBanSuperAdmin: "Cannot ban a super admin",
    };
    return map[key] ?? key;
  },
}));

const routerMocks = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => routerMocks,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/lib/api/users", () => ({ toggleUserBan: vi.fn() }));

const toggleUserBanMock = toggleUserBan as ReturnType<typeof vi.fn>;
const toastErrorMock = toast.error as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  toggleUserBanMock.mockResolvedValue({});
});

describe("BanToggleDialog", () => {
  it("renders nothing when the viewer cannot ban the target (§7.1)", () => {
    withQuery(
      <BanToggleDialog
        userId="u_9"
        isBanned={false}
        targetRole="SUPER_ADMIN"
        viewerRole="ADMIN"
      />,
    );
    expect(screen.queryByRole("button", { name: "Ban" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unban" })).toBeNull();
  });

  it("as ADMIN it still renders for a non-super-admin target", () => {
    withQuery(
      <BanToggleDialog
        userId="u_2"
        isBanned={false}
        targetRole="AUTHOR"
        viewerRole="ADMIN"
      />,
    );
    expect(screen.getByRole("button", { name: "Ban" })).toBeTruthy();
  });

  it("as SUPER_ADMIN it renders even for a super-admin target", () => {
    withQuery(
      <BanToggleDialog
        userId="u_0"
        isBanned={false}
        targetRole="SUPER_ADMIN"
        viewerRole="SUPER_ADMIN"
      />,
    );
    expect(screen.getByRole("button", { name: "Ban" })).toBeTruthy();
  });

  it("bans on confirm when the user is active", async () => {
    const onBanToggled = vi.fn();
    withQuery(
      <BanToggleDialog
        userId="u_2"
        isBanned={false}
        targetRole="AUTHOR"
        viewerRole="ADMIN"
        onBanToggled={onBanToggled}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ban" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Ban user?")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Ban" }));

    await vi.waitFor(() => {
      expect(toggleUserBanMock).toHaveBeenCalledWith("u_2", true);
      expect(onBanToggled).toHaveBeenCalledWith(true);
      expect(routerMocks.refresh).toHaveBeenCalled();
    });
  });

  it("lifts the ban when the user is already banned", async () => {
    const onBanToggled = vi.fn();
    withQuery(
      <BanToggleDialog
        userId="u_2"
        isBanned={true}
        targetRole="AUTHOR"
        viewerRole="ADMIN"
        onBanToggled={onBanToggled}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Unban" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Unban user?")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Unban" }));

    await vi.waitFor(() => {
      expect(toggleUserBanMock).toHaveBeenCalledWith("u_2", false);
      expect(onBanToggled).toHaveBeenCalledWith(false);
      expect(routerMocks.refresh).toHaveBeenCalled();
    });
  });

  it("shows the cannot-ban-super-admin error on a 403", async () => {
    toggleUserBanMock.mockRejectedValue(
      new ApiError({ statusCode: 403, message: "Forbidden" }),
    );
    withQuery(
      <BanToggleDialog
        userId="u_2"
        isBanned={false}
        targetRole="AUTHOR"
        viewerRole="ADMIN"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ban" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Ban" }));

    await vi.waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Cannot ban a super admin",
      ),
    );
  });
});