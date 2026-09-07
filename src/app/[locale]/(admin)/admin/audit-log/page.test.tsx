import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const { calls } = vi.hoisted(() => ({
  calls: { requireMinRole: vi.fn() },
}));

vi.mock("@/lib/auth/require-role", () => ({
  requireMinRole: async (minRole: string, path: string, locale: string) => {
    calls.requireMinRole(minRole, path, locale);
    return { role: "SUPER_ADMIN" };
  },
}));

vi.mock("@/features/dashboard/components/audit-log-table", () => ({
  AuditLogTable: () => <div>audit-log-table</div>,
}));

import AdminAuditLogPage from "./page";

async function renderPage(locale: "ar" | "en" = "en") {
  return render(
    await AdminAuditLogPage({ params: Promise.resolve({ locale }) }),
  );
}

describe("AdminAuditLogPage (§39.13 SUPER_ADMIN-only)", () => {
  afterEach(() => {
    cleanup();
    calls.requireMinRole.mockClear();
  });

  it("renders the heading and the audit log table", async () => {
    await renderPage();
    expect(screen.getByText("title")).toBeTruthy();
    expect(screen.getByText("audit-log-table")).toBeTruthy();
  });

  it("gates the page at SUPER_ADMIN for en", async () => {
    await renderPage("en");
    expect(calls.requireMinRole).toHaveBeenCalledWith(
      "SUPER_ADMIN",
      "/en/admin/audit-log",
      "en",
    );
  });

  it("gates the page at SUPER_ADMIN for ar", async () => {
    await renderPage("ar");
    expect(calls.requireMinRole).toHaveBeenCalledWith(
      "SUPER_ADMIN",
      "/admin/audit-log",
      "ar",
    );
  });
});