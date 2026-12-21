import { expect, test } from "@playwright/test";

const DARK_PAGE = "oklch(0.173 0 0)";

test.use({ colorScheme: "light" });

test("a chosen dark theme shows on reload before the app's script runs", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Dark theme" }).click();

  await page.route("**/assets/*.js", (route) => route.abort());
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
});
