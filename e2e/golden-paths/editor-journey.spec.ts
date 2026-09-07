import { test, expect } from "@playwright/test";
import { loginAs } from "../helpers/auth";

test.describe("Golden Path 3: Editor publishing & moderation workflow", () => {
  test("editor reviews and publishes a pending article", async ({ page }) => {
    const editorEmail =
      process.env.E2E_EDITOR_EMAIL ?? "e2e-editor@test.rawayadomyat.com";
    const editorPassword =
      process.env.E2E_EDITOR_PASSWORD ?? "EditorPass123!";

    await loginAs(page, editorEmail, editorPassword);

    await page.goto("/admin/articles");
    await expect(page).toHaveURL(/\/admin\/articles/);

    // Look for any pending article or first article in table
    const articleLink = page
      .locator("table tbody tr a, .stagger-item a")
      .first();

    if (await articleLink.isVisible()) {
      await articleLink.click();

      // Look for publish button
      const publishButton = page
        .locator("button", { hasText: /نشر|publish/i })
        .first();

      if (await publishButton.isVisible()) {
        await publishButton.click();

        // Confirm publish dialog if present
        const confirmDialog = page
          .locator("button", { hasText: /تأكيد|confirm/i })
          .last();
        if (await confirmDialog.isVisible()) {
          await confirmDialog.click();
        }

        await expect(
          page.getByText(/منشور|published|تم النشر/i).first(),
        ).toBeVisible({ timeout: 10000 });
      }
    }
  });

  test("editor moderates a comment in the queue", async ({ page }) => {
    const editorEmail =
      process.env.E2E_EDITOR_EMAIL ?? "e2e-editor@test.rawayadomyat.com";
    const editorPassword =
      process.env.E2E_EDITOR_PASSWORD ?? "EditorPass123!";

    await loginAs(page, editorEmail, editorPassword);

    await page.goto("/admin/comments");
    await expect(page).toHaveURL(/\/admin\/comments/);

    const firstRow = page.locator("table tbody tr").first();

    // If there is a pending comment in queue, approve it
    if (await firstRow.isVisible()) {
      const approveButton = firstRow
        .locator("button", { hasText: /قبول|approve/i })
        .first();
      if (await approveButton.isVisible()) {
        await approveButton.click();
        await expect(
          page.getByText(/تمت الموافقة|approved|تم قبول/i).first(),
        ).toBeVisible({ timeout: 10000 });
      }
    }
  });
});
