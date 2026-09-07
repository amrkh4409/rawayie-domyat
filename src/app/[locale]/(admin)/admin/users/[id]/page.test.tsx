import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      assignRole: "Change role",
      ban: "Ban",
      unban: "Unban",
      delete: "Delete user",
      banConfirm: "Ban user?",
      unbanConfirm: "Unban user?",
      deleteConfirm: "Delete user?",
      deleteWarning: "This action cannot be undone",
      cannotBanSuperAdmin: "Cannot ban a super admin",
      cannotAssignAboveCeiling: "Cannot assign above ceiling",
    };
    return map[key] ?? key;
  },
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/api/users", () => ({
  getUserById: vi.fn(),
  assignUserRole: vi.fn(),
  toggleUserBan: vi.fn(),
  deleteUser: vi.fn(),
}));

const { roleState, notFound, redirectMock } = vi.hoisted(() => ({
  roleState: { value: "ADMIN" as string },
  notFound: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
}));

vi.mock("@/lib/auth/require-role", () => ({
  requireMinRole: async () => ({ role: roleState.value }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "session=test" }),
}));

import { getUserById } from "@/lib/api/users";
import { ApiError, SessionExpiredError } from "@/lib/api/errors";
import AdminUserDetailPage from "./page";
import type { AdminUserDetail } from "@/types/api/user";

const getUserByIdMock = getUserById as ReturnType<typeof vi.fn>;

function user(overrides: Partial<AdminUserDetail> = {}): AdminUserDetail {
  return {
    id: "u_1",
    name: "سارة",
    email: "sara@example.com",
    role: "EDITOR",
    avatarUrl: null,
    isActive: true,
    isBanned: false,
    createdAt: "2026-01-05T00:00:00Z",
    bio: null,
    emailVerifiedAt: null,
    updatedAt: "2026-01-05T00:00:00Z",
    ...overrides,
  };
}

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

async function renderPage(id = "u_1", locale: "ar" | "en" = "en") {
  const ui = await AdminUserDetailPage({
    params: Promise.resolve({ id, locale }),
  });
  return withQuery(ui);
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

describe("AdminUserDetailPage (§7.1 role-ceiling composition)", () => {
  afterEach(() => {
    vi.clearAllMocks();
    getUserByIdMock.mockResolvedValue(user());
  });

  it("renders the profile card with role and banned badges", async () => {
    getUserByIdMock.mockResolvedValue(
      user({ role: "SUPER_ADMIN", isBanned: true }),
    );
    await renderPage();

    expect(screen.getByText("سارة")).toBeTruthy();
    expect(screen.getByText("sara@example.com")).toBeTruthy();
    expect(screen.getByText("SUPER_ADMIN")).toBeTruthy();
    expect(screen.getByText("banned")).toBeTruthy();
  });

  it("as ADMIN viewing a SUPER_ADMIN: no ban, no delete, restricted role options", async () => {
    roleState.value = "ADMIN";
    getUserByIdMock.mockResolvedValue(user({ role: "SUPER_ADMIN" }));
    await renderPage();

    expect(screen.getByRole("button", { name: "Change role" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ban" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unban" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete user" })).toBeNull();

    fireEventOpenRoleAssign();
    for (const r of ["USER", "AUTHOR", "EDITOR"]) {
      expect(screen.getByRole("option", { name: r })).toBeTruthy();
    }
    expect(screen.queryByRole("option", { name: "ADMIN" })).toBeNull();
    expect(screen.queryByRole("option", { name: "SUPER_ADMIN" })).toBeNull();
  });

  it("as SUPER_ADMIN it exposes the full control set", async () => {
    roleState.value = "SUPER_ADMIN";
    getUserByIdMock.mockResolvedValue(user({ role: "SUPER_ADMIN" }));
    await renderPage();

    expect(screen.getByRole("button", { name: "Change role" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ban" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete user" })).toBeTruthy();
  });

  it("calls notFound() when the user is missing (404)", async () => {
    getUserByIdMock.mockRejectedValue(
      new ApiError({ statusCode: 404, message: "Not Found" }),
    );
    notFound.mockImplementation(() => {
      throw new Error("NOT_FOUND");
    });

    await expect(renderPage("nope")).rejects.toThrow("NOT_FOUND");
    expect(getUserByIdMock).toHaveBeenCalledWith("nope", {
      cookie: "session=test",
    });
  });

  it("rethrows non-404 errors", async () => {
    getUserByIdMock.mockRejectedValue(
      new ApiError({ statusCode: 500, message: "Boom" }),
    );

    await expect(renderPage("u_1")).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it("redirects to login when the session expires mid-page (SessionExpiredError)", async () => {
    roleState.value = "ADMIN";
    getUserByIdMock.mockRejectedValue(new SessionExpiredError());
    redirectMock.mockImplementation(() => {
      throw new Error("REDIRECT");
    });

    await expect(renderPage("u_1")).rejects.toThrow("REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith(
      expect.objectContaining({
        href: expect.objectContaining({
          pathname: "/login",
          query: expect.objectContaining({ next: "/en/admin/users/u_1" }),
        }),
      }),
    );
  });
});

function fireEventOpenRoleAssign() {
  fireEvent.click(screen.getByRole("button", { name: "Change role" }));
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("combobox"),
  );
}