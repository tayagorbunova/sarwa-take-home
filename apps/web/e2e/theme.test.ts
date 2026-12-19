import { expect, test } from "@playwright/test";

const LIGHT_PAGE = "oklch(1 0 0)";

const DARK_PAGE = "oklch(0.173 0 0)";

test.use({ colorScheme: "light" });

test("a chosen dark theme shows on reload before the app's script runs", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("radio", { name: "Dark" }).click();

  await page.route("**/assets/*.js", (route) => route.abort());
  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
});

test("choosing System after Dark follows the system again on reload", async ({ page }) => {
  await page.goto("/components");
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.getByRole("radio", { name: "System" }).click();

  await page.reload();

  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT_PAGE);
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

  await page.getByRole("radio", { name: "Dark" }).click();

  await expect(page.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
});

test("a theme chosen in one tab shows in other open tabs, with or without the toggle", async ({
  page,
  context,
}) => {
  const tabWithoutToggle = await context.newPage();
  await tabWithoutToggle.goto("/");
  const tabWithToggle = await context.newPage();
  await tabWithToggle.goto("/components");

  await page.goto("/components");
  await page.getByRole("radio", { name: "Dark" }).click();

  await expect(tabWithoutToggle.locator("body")).toHaveCSS("background-color", DARK_PAGE);
  await expect(tabWithToggle.getByRole("radio", { name: "Dark" })).toBeChecked();
});
