import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: "light" });

test("on a phone, the menu holds the theme, language and demo settings", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });

  await menu.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "oklch(0.173 0 0)");
  await expect(menu.getByRole("radio", { name: "Pre-market" })).toBeVisible();

  await menu.getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar\/?$/);
});
