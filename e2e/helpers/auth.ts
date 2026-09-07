import type { Page } from "@playwright/test";

/**
 * Shared authentication helper for Playwright golden-path E2E tests.
 * Handles language-agnostic form submission across both Arabic and English locales.
 */
export async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/login");

  // Locate inputs using standard HTML semantics so both locales pass reliably
  const emailInput = page.locator('input[type="email"]');
  await emailInput.waitFor({ state: "visible" });
  await emailInput.fill(email);

  const passwordInput = page.locator('input[type="password"]');
  await passwordInput.waitFor({ state: "visible" });
  await passwordInput.fill(password);

  const submitButton = page.locator('button[type="submit"]');
  await submitButton.click();

  // Wait until redirect lands out of the login screen
  await page.waitForURL((url) => !url.pathname.includes("/login"), {
    timeout: 15000,
  });
}
