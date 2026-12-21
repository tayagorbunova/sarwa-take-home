import { expect, test } from "@playwright/test";

const DARK_PAGE = "oklch(0.173 0 0)";

test.use({ colorScheme: "light" });

test("a chosen dark theme shows on reload before the app's script runs", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();

  await page.route("**/assets/*.js", (route) => route.abort());
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
});

test("the switch follows the system's theme while no theme is chosen", async ({ page }) => {
  await page.goto("/components");

  await page.emulateMedia({ colorScheme: "dark" });

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("the theme still switches when the browser blocks site data", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "localStorage", {
      get() {
        throw new DOMException("Site data is blocked", "SecurityError");
      },
    });
  });
  await page.goto("/components");

  await page.getByRole("button", { name: "Switch to dark theme" }).click();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});
