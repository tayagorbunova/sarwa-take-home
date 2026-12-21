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

test("going back from the Watchlist view shows All again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Watchlist 0" }).click();
  await expect(page.getByText("No stocks yet")).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("radio", { name: "All" })).toBeChecked();
});

test("a star in one tab shows in another", async ({ context }) => {
  const first = await context.newPage();
  const second = await context.newPage();
  await first.goto("/");
  await second.goto("/");
  const secondApple = second.getByRole("button", { name: "Watch Apple" });
  await expect(secondApple).toHaveAttribute("aria-pressed", "false");

  await first.getByRole("button", { name: "Watch Apple" }).click();

  await expect(secondApple).toHaveAttribute("aria-pressed", "true");
});
