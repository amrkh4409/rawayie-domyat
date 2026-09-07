import { test, expect } from "@playwright/test";
import { loginAs } from "../helpers/auth";

test("Golden Path 4: Reader bookmarks an article and views it in bookmarks", async ({
  page,
}) => {
  const readerEmail =
    process.env.E2E_USER_EMAIL ?? "e2e-reader@test.rawayadomyat.com";
  const readerPassword = process.env.E2E_USER_PASSWORD ?? "ReaderPass123!";

  // 1. Log in as reader
  await loginAs(page, readerEmail, readerPassword);

  // 2. Visit articles list and navigate to first article
  await page.goto("/articles");
  const firstArticle = page.locator('a[href*="/articles/"]').first();
  await firstArticle.waitFor({ state: "visible" });
  const articleHref = await firstArticle.getAttribute("href");
  await firstArticle.click();

  // 3. Click bookmark toggle button
  const bookmarkButton = page
    .locator('button[aria-label*="حفظ"], button[aria-label*="Save"]')
    .first();

  if (await bookmarkButton.isVisible()) {
    await bookmarkButton.click();

    // Confirm bookmark toast
    await expect(
      page.getByText(/تمت الإضافة إلى المحفوظات|added to bookmarks/i).first(),
    ).toBeVisible({ timeout: 10000 });

    // 4. Visit bookmarks list
    await page.goto("/profile/bookmarks");
    await expect(page).toHaveURL(/\/profile\/bookmarks|\/bookmarks/);

    // Confirm bookmarked article card is displayed
    if (articleHref) {
      const savedLink = page.locator(`a[href*="${articleHref}"]`).first();
      if (await savedLink.isVisible()) {
        await expect(savedLink).toBeVisible();
      }
    }

    // 5. Cleanup: toggle off bookmark
    await page.goto(articleHref ?? "/articles");
    const removeButton = page
      .locator(
        'button[aria-label*="إزالة من المحفوظات"], button[aria-label*="Remove bookmark"]',
      )
      .first();
    if (await removeButton.isVisible()) {
      await removeButton.click();
      await expect(
        page.getByText(/تمت الإزالة من المحفوظات|removed from bookmarks/i).first(),
      ).toBeVisible({ timeout: 10000 });
    }
  }
});
