import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/i18n/navigation", () => ({
  redirect: vi.fn().mockImplementation(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

import { getServerSession } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { requireMinRole, requireSession } from "@/lib/auth/require-role";

const mockSession = getServerSession as ReturnType<typeof vi.fn>;
const mockRedirect = redirect as unknown as ReturnType<typeof vi.fn>;

const SAFE_USER = {
  id: "c000000000000000000000000",
  name: "Omar",
  email: "omar@test.com",
  role: "USER" as const,
  avatarUrl: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("requireSession", () => {
  it("returns the user when authenticated", async () => {
    mockSession.mockResolvedValue(SAFE_USER);
    const user = await requireSession("/dashboard", "en");
    expect(user).toEqual(SAFE_USER);
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("redirects to /login with ?next= when anonymous", async () => {
    mockSession.mockResolvedValue(null);
    await expect(requireSession("/dashboard/edit", "en")).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith({
      href: { pathname: "/login", query: { next: "/dashboard/edit" } },
      locale: "en",
    });
  });
});

describe("requireMinRole", () => {
  it("returns user when role rank >= minRole", async () => {
    mockSession.mockResolvedValue({ ...SAFE_USER, role: "EDITOR" });
    const user = await requireMinRole("EDITOR", "/admin", "ar");
    expect(user.role).toBe("EDITOR");
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("redirects to /403 when role rank < minRole", async () => {
    mockSession.mockResolvedValue({ ...SAFE_USER, role: "USER" });
    await expect(requireMinRole("EDITOR", "/admin", "ar")).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith({
      href: "/403",
      locale: "ar",
    });
  });

  it("redirects to /login when no session, regardless of minRole", async () => {
    mockSession.mockResolvedValue(null);
    await expect(requireMinRole("ADMIN", "/settings", "en")).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith({
      href: { pathname: "/login", query: { next: "/settings" } },
      locale: "en",
    });
  });
});
