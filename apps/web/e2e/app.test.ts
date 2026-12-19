import { expect, test } from "@playwright/test";

test("the built app opens through the server", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Sarwa take-home" })).toBeVisible();
});
