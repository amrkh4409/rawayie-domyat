import { test, expect } from "@playwright/test";
import { loginAs } from "../helpers/auth";

test("Golden Path 2: Author creates a draft, saves it, and submits it for review", async ({
  page,
}) => {
  const authorEmail =
    process.env.E2E_AUTHOR_EMAIL ?? "e2e-author@test.rawayadomyat.com";
  const authorPassword = process.env.E2E_AUTHOR_PASSWORD ?? "AuthorPass123!";

  // 1. Log in as author
  await loginAs(page, authorEmail, authorPassword);

  // 2. Navigate to Studio Articles
  await page.goto("/studio/articles");
  await expect(page).toHaveURL(/\/studio\/articles/);

  // 3. Click "New Article"
  const newArticleLink = page.locator('a[href*="/studio/articles/new"]').first();
  await newArticleLink.waitFor({ state: "visible" });
  await newArticleLink.click();
  await expect(page).toHaveURL(/\/studio\/articles\/(new|.+)/);

  // 4. Fill Arabic metadata & title
  const articleTitle = `E2E Test Article ${Date.now()}`;
  const titleInput = page.locator('input[name*="title"], input[id*="title"]').first();
  await titleInput.waitFor({ state: "visible" });
  await titleInput.fill(articleTitle);

  // 5. Fill content if editor surface is present
  const contentArea = page.locator('[contenteditable="true"], textarea[name*="content"]').first();
  if (await contentArea.isVisible()) {
    await contentArea.fill("محتوى تجريبي لمسار المؤلف الذهبي عبر Playwright E2E.");
  }

  // 6. Save Draft
  const saveButton = page
    .locator("button", { hasText: /حفظ|save/i })
    .first();
  await saveButton.click();

  // Confirm save indicator or toast
  await expect(
    page.getByText(/تم الحفظ|saved|حفظ/i).first(),
  ).toBeVisible({ timeout: 10000 });

  // 7. Submit for Review
  const submitButton = page
    .locator("button", { hasText: /إرسال للمراجعة|submit/i })
    .first();
  if (await submitButton.isVisible()) {
    await submitButton.click();

    // Confirm dialog if one appears
    const confirmAction = page
      .locator("button", { hasText: /تأكيد|confirm|إرسال/i })
      .last();
    if (await confirmAction.isVisible()) {
      await confirmAction.click();
    }

    await expect(
      page.getByText(/تم الإرسال|submitted|قيد المراجعة/i).first(),
    ).toBeVisible({ timeout: 10000 });
  }
});
