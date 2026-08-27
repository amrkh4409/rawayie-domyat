/**
 * Integration test — hits the live dev backend directly (no mocks).
 * Only runs when LIVE_API=1 is set, to keep it out of the default suite.
 *
 * Uses disposable test accounts — never production data (§38).
 */
import { describe, it, expect } from "vitest";
import { register, login, getCurrentUser, logout } from "@/lib/api/auth";

const LIVE = process.env.LIVE_API === "1";

describe.skipIf(!LIVE)("auth loop (live backend)", () => {
  const email = `test-${Date.now()}@example.com`;
  const password = "Test!12345";
  const name = "Integration Test";

  it("register → session is immediately active → logout clears it", async () => {
    // Register
    await register({ name, email, password });

    // Session should be active immediately (auto-login on register)
    const user = await getCurrentUser();
    expect(user?.email).toBe(email);

    // Logout
    await logout();

    // Session should be cleared
    const afterLogout = await getCurrentUser();
    expect(afterLogout).toBeNull();
  });

  it("login → getCurrentUser returns user → logout clears it", async () => {
    // Register first so the account exists
    await register({ name, email, password }).catch(() => {});

    // Login
    await login({ email, password });

    // Verify session
    const user = await getCurrentUser();
    expect(user?.email).toBe(email);

    // Logout
    await logout();

    // Verify cleared
    const afterLogout = await getCurrentUser();
    expect(afterLogout).toBeNull();
  });
});
