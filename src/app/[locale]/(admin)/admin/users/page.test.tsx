import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const { roleState, calls } = vi.hoisted(() => ({
  roleState: { value: "ADMIN" as string },
  calls: { requireMinRole: vi.fn() },
}));

vi.mock("@/lib/auth/require-role", () => ({
  requireMinRole: async (minRole: string, path: string, locale: string) => {
    calls.requireMinRole(minRole, path, locale);
    return { role: roleState.value };
  },
}));

vi.mock("@/features/users/components/user-table", () => ({
  UserTable: () => <div>user-table</div>,
}));

import AdminUsersPage from "./page";

async function renderPage(locale: "ar" | "en" = "en") {
  return render(
    await AdminUsersPage({ params: Promise.resolve({ locale }) }),
  );
}

describe("AdminUsersPage", () => {
  afterEach(() => {
    cleanup();
    calls.requireMinRole.mockClear();
  });

  it("renders the heading and the user table", async () => {
    await renderPage();

    expect(screen.getByText("title")).toBeTruthy();
    expect(screen.getByText("user-table")).toBeTruthy();
  });

  it("gates the page at ADMIN for en", async () => {
    await renderPage("en");
    expect(calls.requireMinRole).toHaveBeenCalledWith(
      "ADMIN",
      "/en/admin/users",
      "en",
    );
  });

  it("gates the page at ADMIN for ar", async () => {
    await renderPage("ar");
    expect(calls.requireMinRole).toHaveBeenCalledWith(
      "ADMIN",
      "/admin/users",
      "ar",
    );
  });
});