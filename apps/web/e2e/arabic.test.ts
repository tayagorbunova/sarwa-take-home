import { expect, test } from "@playwright/test";

test("Arabic switches the page to right to left", async ({ page }) => {
  await page.goto("/ar");

  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("links on an Arabic page keep the Arabic address", async ({ page }) => {
  await page.goto("/ar");

  await page.getByRole("link", { name: "Apple" }).click();

  await expect(page).toHaveURL(/\/ar\/stocks\/AAPL$/);
  await expect(page.getByRole("heading", { name: "Apple", level: 1 })).toBeVisible();
});

test("English addresses have no language prefix", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Apple" }).click();

  await expect(page).toHaveURL(/\/stocks\/AAPL$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});
