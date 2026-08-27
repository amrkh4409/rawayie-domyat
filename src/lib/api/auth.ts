import { apiFetch } from "@/lib/api/client";
import type {
  AuthSessionResponse,
  ChangePasswordBody,
  ForgotPasswordBody,
  LoginBody,
  RegisterBody,
  ResetPasswordBody,
  VerifyEmailBody,
} from "@/types/api/auth";
import type { SafeUser } from "@/types/api/user";

/**
 * All exempt-from-CSRF per §9 (no csrf_token cookie may exist yet).
 * Session responses are `{ user: SafeUser }`.
 */

export function register(body: RegisterBody) {
  return apiFetch<AuthSessionResponse>("/auth/register", { method: "POST", body });
}

export function login(body: LoginBody) {
  return apiFetch<AuthSessionResponse>("/auth/login", { method: "POST", body });
}

/** Internal — called centrally by lib/api/client.ts, never from pages. */
export function refresh() {
  return apiFetch<AuthSessionResponse>("/auth/refresh", { method: "POST" });
}

/**
 * Returns null on failure rather than throwing — this is the ONE call site
 * that treats "not authenticated" as a normal, expected outcome instead of
 * an error to surface (session bootstrap needs a null case, not a toast).
 * By the time an error reaches this catch, apiFetch has already exhausted
 * its own refresh-retry, so swallowing SessionExpiredError here is correct.
 */
export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    return await apiFetch<SafeUser>("/auth/me");
  } catch {
    return null;
  }
}

export function logout() {
  return apiFetch<void>("/auth/logout", { method: "POST" });
}

export function logoutAll() {
  return apiFetch<void>("/auth/logout-all", { method: "POST" });
}

export function changePassword(body: ChangePasswordBody) {
  return apiFetch<void>("/auth/change-password", { method: "PATCH", body });
}

export function verifyEmail(body: VerifyEmailBody) {
  return apiFetch<void>("/auth/verify-email", {
    method: "POST",
    body,
  });
}

export function forgotPassword(body: ForgotPasswordBody) {
  return apiFetch<void>("/auth/forgot-password", {
    method: "POST",
    body,
  });
}

export function resetPassword(body: ResetPasswordBody) {
  return apiFetch<void>("/auth/reset-password", {
    method: "POST",
    body,
  });
}
