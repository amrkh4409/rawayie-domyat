import { test, expect } from "@playwright/test";
import { loginAs } from "../helpers/auth";

test("Golden Path 1: Guest reads an article, logs in, and posts a comment", async ({
  page,
}) => {
  // 1. Browse homepage as a guest
  await page.goto("/");
  const firstArticleLink = page.locator('a[href*="/articles/"]').first();
  await firstArticleLink.waitFor({ state: "visible" });
  await firstArticleLink.click();
  await expect(page).toHaveURL(/\/articles\//);

  const articleUrl = page.url();

  // 2. Guest sees login gate for commenting
  const loginGate = page
    .locator('a[href*="/login"]', {
      hasText: /تسجيل|دخول|log in|sign in/i,
    })
    .first();
  await expect(loginGate).toBeVisible();

  // 3. Authenticate with Reader credentials
  const readerEmail =
    process.env.E2E_USER_EMAIL ?? "e2e-reader@test.rawayadomyat.com";
  const readerPassword = process.env.E2E_USER_PASSWORD ?? "ReaderPass123!";
  await loginAs(page, readerEmail, readerPassword);

  // 4. Navigate directly back to the article
  await page.goto(articleUrl);

  // 5. Submit comment as authenticated user
  const commentTextarea = page.locator("textarea");
  await commentTextarea.waitFor({ state: "visible" });
  await commentTextarea.fill(`E2E test comment ${Date.now()}`);

  const submitButton = page
    .locator("button", { hasText: /نشر|إرسال|post|send|submit/i })
    .first();
  await submitButton.click();

  // 6. Confirm pending moderation toast appears per §21 rules
  await expect(
    page
      .getByText(
        /بانتظار المراجعة|قيد المراجعة|awaiting|moderation|pending|مراجعة/i,
      )
      .first(),
  ).toBeVisible({ timeout: 10000 });
});
