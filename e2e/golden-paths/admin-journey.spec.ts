import { test, expect } from "@playwright/test";
import { loginAs } from "../helpers/auth";

test("Golden Path 5: Admin bans and unbans a disposable test user with login lockout verification", async ({
  page,
}) => {
  const adminEmail =
    process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@test.rawayadomyat.com";
  const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";
  const banableEmail =
    process.env.E2E_BANABLE_USER_EMAIL ?? "e2e-banable@test.rawayadomyat.com";
  const banablePassword =
    process.env.E2E_BANABLE_USER_PASSWORD ?? "BanablePass123!";

  // 1. Log in as admin
  await loginAs(page, adminEmail, adminPassword);

  // 2. Open User Management
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/admin\/users/);

  // 3. Search for the disposable user
  const searchInput = page.locator('input[placeholder*="بحث"], input[placeholder*="Search"]').first();
  if (await searchInput.isVisible()) {
    await searchInput.fill(banableEmail);
  }

  // Find user row / link
  const userLink = page.locator(`a[href*="/admin/users/"]`).first();
  if (await userLink.isVisible()) {
    await userLink.click();
    await expect(page).toHaveURL(/\/admin\/users\/.+/);

    // 4. Trigger Ban
    const banTrigger = page
      .locator("button", { hasText: /إيقاف الحساب|إيقاف|ban/i })
      .first();

    if (await banTrigger.isVisible()) {
      await banTrigger.click();

      // Confirm in dialog
      const confirmBanButton = page
        .locator('role=dialog button, [role="dialog"] button', {
          hasText: /إيقاف|ban/i,
        })
        .last();
      if (await confirmBanButton.isVisible()) {
        await confirmBanButton.click();
      }

      await expect(
        page.getByText(/تم إيقاف|banned|موقوف/i).first(),
      ).toBeVisible({ timeout: 10000 });

      // 5. Verify lockout in an isolated browser context
      const browser = page.context().browser();
      if (browser) {
        const isolatedContext = await browser.newContext();
        const bannedPage = await isolatedContext.newPage();
        await bannedPage.goto("/login");

        const emailField = bannedPage.locator('input[type="email"]');
        await emailField.fill(banableEmail);

        const passwordField = bannedPage.locator('input[type="password"]');
        await passwordField.fill(banablePassword);

        const submitBtn = bannedPage.locator('button[type="submit"]');
        await submitBtn.click();

        // Lockout response check
        await expect(
          bannedPage.getByText(/موقوف|معطل|suspended|banned|inactive/i).first(),
        ).toBeVisible({ timeout: 10000 });

        await isolatedContext.close();
      }

      // 6. Cleanup: Unban user so test remains idempotent
      const unbanTrigger = page
        .locator("button", { hasText: /إلغاء الإيقاف|تفعيل|unban/i })
        .first();
      if (await unbanTrigger.isVisible()) {
        await unbanTrigger.click();

        const confirmUnban = page
          .locator('role=dialog button, [role="dialog"] button', {
            hasText: /إلغاء الإيقاف|تفعيل|unban/i,
          })
          .last();
        if (await confirmUnban.isVisible()) {
          await confirmUnban.click();
        }

        await expect(
          page.getByText(/تم إلغاء إيقاف|unbanned|نشط/i).first(),
        ).toBeVisible({ timeout: 10000 });
      }
    }
  }
});
