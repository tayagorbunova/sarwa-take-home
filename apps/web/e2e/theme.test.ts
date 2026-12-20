import { expect, type Page, test } from "@playwright/test";

const DARK_PAGE = "oklch(0.173 0 0)";

test.use({ colorScheme: "light" });

async function waitForNextFrame(page: Page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

test("a chosen dark theme shows on reload before the app's script runs", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();

  await page.route("**/assets/*.js", (route) => route.abort());
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
});

test("switching back to the system's theme follows the system again instead of pinning it", async ({
  page,
}) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("a chosen theme stays when the system's theme changes to match it and back", async ({
  page,
}) => {
  await page.goto("/components");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();

  await page.emulateMedia({ colorScheme: "dark" });
  await waitForNextFrame(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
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

test("a theme chosen in one tab shows in other open tabs, with or without the switch", async ({
  page,
  context,
}) => {
  const tabWithoutSwitch = await context.newPage();
  await tabWithoutSwitch.goto("/");
  const tabWithSwitch = await context.newPage();
  await tabWithSwitch.goto("/components");

  await page.goto("/components");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();

  await expect(tabWithoutSwitch.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(tabWithSwitch.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});
