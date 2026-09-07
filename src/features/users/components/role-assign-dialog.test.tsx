import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { RoleAssignDialog } from "./role-assign-dialog";
import { assignUserRole } from "@/lib/api/users";
import type { UserRole } from "@/types/api/enums";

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
      assignRole: "Assign role",
      cannotAssignAboveCeiling: "Cannot assign above ceiling",
    };
    return map[key] ?? key;
  },
}));

const routerMocks = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => routerMocks,
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/lib/api/users", () => ({ assignUserRole: vi.fn() }));

const assignUserRoleMock = assignUserRole as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  assignUserRoleMock.mockResolvedValue({});
});

function renderAndOpen(ui: ReactNode) {
  withQuery(ui);
  fireEvent.click(screen.getByRole("button", { name: "Assign role" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("combobox"));
  return { dialog };
}

describe("RoleAssignDialog", () => {
  it("renders nothing when the viewer may not assign any role", () => {
    withQuery(
      <RoleAssignDialog userId="u_1" currentRole="USER" viewerRole="EDITOR" />,
    );
    expect(screen.queryByRole("button", { name: "Assign role" })).toBeNull();
  });

  it("as ADMIN, options never include ADMIN or SUPER_ADMIN (§7.1 ceiling)", () => {
    renderAndOpen(
      <RoleAssignDialog userId="u_1" currentRole="USER" viewerRole="ADMIN" />,
    );

    for (const r of ["USER", "AUTHOR", "EDITOR"] as UserRole[]) {
      expect(screen.getByRole("option", { name: r })).toBeTruthy();
    }
    expect(screen.queryByRole("option", { name: "ADMIN" })).toBeNull();
    expect(
      screen.queryByRole("option", { name: "SUPER_ADMIN" }),
    ).toBeNull();
  });

  it("as SUPER_ADMIN, options include every role", () => {
    renderAndOpen(
      <RoleAssignDialog
        userId="u_1"
        currentRole="USER"
        viewerRole="SUPER_ADMIN"
      />,
    );

    for (const r of ["USER", "AUTHOR", "EDITOR", "ADMIN", "SUPER_ADMIN"]) {
      expect(screen.getByRole("option", { name: r })).toBeTruthy();
    }
  });

  it("disables confirm while the selection is unchanged", () => {
    // Open only the dialog — a Select listbox would aria-hide the confirm.
    withQuery(
      <RoleAssignDialog userId="u_1" currentRole="AUTHOR" viewerRole="ADMIN" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Assign role" }));
    const confirm = within(screen.getByRole("dialog")).getByRole("button", {
      name: "Assign role",
    });
    expect(confirm).toHaveProperty("disabled", true);
  });

  it("submits the selected role on confirm and calls onRoleAssigned and refresh", async () => {
    const onRoleAssigned = vi.fn();
    const { dialog } = renderAndOpen(
      <RoleAssignDialog
        userId="u_1"
        currentRole="USER"
        viewerRole="ADMIN"
        onRoleAssigned={onRoleAssigned}
      />,
    );
    fireEvent.click(screen.getByRole("option", { name: "EDITOR" }));

    const confirm = within(dialog).getByRole("button", { name: "Assign role" });
    fireEvent.click(confirm);

    await vi.waitFor(() => {
      expect(assignUserRoleMock).toHaveBeenCalledWith("u_1", "EDITOR");
      expect(onRoleAssigned).toHaveBeenCalledWith("EDITOR");
      expect(routerMocks.refresh).toHaveBeenCalled();
    });
  });
});