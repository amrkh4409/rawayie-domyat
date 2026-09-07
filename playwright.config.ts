import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E configuration for golden-path journeys (M13).
 * fullyParallel is false because journeys mutate shared database state
 * (creating articles, publishing, commenting, banning accounts) and must run
 * sequentially without cross-test race conditions.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 30000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
