import { expect, test } from "@playwright/test";

test("the Watchlist view stays after a reload, from the page address", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Watch Apple" }).click();

  await page.getByRole("radio", { name: "Watchlist 1" }).click();

  await expect(page).toHaveURL("/?list=watchlist");

  await page.reload();

  await expect(page.getByRole("radio", { name: "Watchlist 1" })).toBeChecked();
  const rows = page.getByRole("main").getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await expect(rows.filter({ hasText: "Apple" })).toBeVisible();
});
