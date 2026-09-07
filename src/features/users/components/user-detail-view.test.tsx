import { describe, expect, it, vi, beforeAll } from "vitest";
import { fireEvent, render, screen, within, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { UserDetailView } from "./user-detail-view";
import { assignUserRole, toggleUserBan } from "@/lib/api/users";
import type { AdminUserDetail } from "@/types/api/user";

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
      assignRole: "Change role",
      ban: "Ban",
      unban: "Unban",
      banned: "Banned",
      active: "Active",
      "detail.role": "Role",
      roleGovernance: "Role Governance",
      moderation: "Moderation",
      dangerZone: "Danger Zone",
      accountInfo: "Account Info",
    };
    return map[key] ?? key;
  },
}));

const routerMocks = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => routerMocks,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/lib/api/users", () => ({
  assignUserRole: vi.fn(),
  toggleUserBan: vi.fn(),
  deleteUser: vi.fn(),
}));

const assignUserRoleMock = assignUserRole as ReturnType<typeof vi.fn>;
const toggleUserBanMock = toggleUserBan as ReturnType<typeof vi.fn>;

function mockUser(overrides: Partial<AdminUserDetail> = {}): AdminUserDetail {
  return {
    id: "u_test_1",
    name: "أحمد الدسوقي",
    email: "ahmed@example.com",
    role: "AUTHOR",
    avatarUrl: null,
    isActive: true,
    isBanned: false,
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-01T10:00:00Z",
    bio: "كاتب ومحرر مهتم بالتراث",
    emailVerifiedAt: "2026-02-01T12:00:00Z",
    ...overrides,
  };
}

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("UserDetailView Reactive State Updates", () => {
  it("renders user information, role badge, and active status", () => {
    const user = mockUser();
    withQuery(<UserDetailView user={user} viewerRole="ADMIN" locale="ar" />);

    expect(screen.getByText("أحمد الدسوقي")).toBeTruthy();
    expect(screen.getByText("ahmed@example.com")).toBeTruthy();
    expect(screen.getAllByText("AUTHOR").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Active")).toBeTruthy();
  });

  it("instantaneously updates the role badge when role change action succeeds", async () => {
    assignUserRoleMock.mockResolvedValue({});
    const user = mockUser({ role: "USER" });
    withQuery(<UserDetailView user={user} viewerRole="ADMIN" locale="ar" />);

    expect(screen.getAllByText("USER").length).toBeGreaterThanOrEqual(1);

    // Open RoleAssignDialog
    fireEvent.click(screen.getByRole("button", { name: "Change role" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("combobox"));

    // Select EDITOR
    fireEvent.click(screen.getByRole("option", { name: "EDITOR" }));

    // Confirm
    fireEvent.click(within(dialog).getByRole("button", { name: "Change role" }));

    await vi.waitFor(() => {
      expect(assignUserRoleMock).toHaveBeenCalledWith("u_test_1", "EDITOR");
      // The page view should now immediately reflect the new role EDITOR
      expect(screen.getAllByText("EDITOR").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("instantaneously updates the status badge when ban action succeeds", async () => {
    toggleUserBanMock.mockResolvedValue({});
    const user = mockUser({ isBanned: false });
    withQuery(<UserDetailView user={user} viewerRole="ADMIN" locale="ar" />);

    expect(screen.getByText("Active")).toBeTruthy();

    // Open Ban dialog
    fireEvent.click(screen.getByRole("button", { name: "Ban" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Ban" }));

    await vi.waitFor(() => {
      expect(toggleUserBanMock).toHaveBeenCalledWith("u_test_1", true);
      // Status badge should immediately show Banned
      expect(screen.getByText("Banned")).toBeTruthy();
      expect(screen.queryByText("Active")).toBeNull();
    });
  });

  it("instantaneously updates the status badge when unban action succeeds", async () => {
    toggleUserBanMock.mockResolvedValue({});
    const user = mockUser({ isBanned: true });
    withQuery(<UserDetailView user={user} viewerRole="ADMIN" locale="ar" />);

    expect(screen.getByText("Banned")).toBeTruthy();

    // Open Unban dialog
    fireEvent.click(screen.getByRole("button", { name: "Unban" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Unban" }));

    await vi.waitFor(() => {
      expect(toggleUserBanMock).toHaveBeenCalledWith("u_test_1", false);
      // Status badge should immediately show Active
      expect(screen.getByText("Active")).toBeTruthy();
      expect(screen.queryByText("Banned")).toBeNull();
    });
  });

  it("syncs state when user prop updates", () => {
    const user = mockUser({ role: "USER" });
    const { rerender } = withQuery(
      <UserDetailView user={user} viewerRole="ADMIN" locale="ar" />,
    );

    expect(screen.getAllByText("USER").length).toBeGreaterThanOrEqual(1);

    act(() => {
      rerender(
        <QueryClientProvider client={new QueryClient()}>
          <UserDetailView
            user={{ ...user, role: "SUPER_ADMIN" }}
            viewerRole="SUPER_ADMIN"
            locale="ar"
          />
        </QueryClientProvider>,
      );
    });

    expect(screen.getAllByText("SUPER_ADMIN").length).toBeGreaterThanOrEqual(1);
  });
});
