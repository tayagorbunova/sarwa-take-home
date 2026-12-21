import { expect, test } from "@playwright/test";

test("the navigation marks the current section and moves between sections", async ({ page }) => {
  await page.goto("/");
  const sections = page.getByRole("navigation", { name: "Sections", exact: true });
  const app = sections.getByRole("link", { name: "App", exact: true });
  const components = sections.getByRole("link", { name: "Components", exact: true });

  await expect(app).toHaveAttribute("aria-current", "page");

  await components.click();

  await expect(page).toHaveURL("/components");
  await expect(page.getByRole("heading", { name: "Components", level: 1 })).toBeVisible();
  await expect(components).toHaveAttribute("aria-current", "page");
  await expect(app).not.toHaveAttribute("aria-current", "page");
});

test("an unknown address says the page wasn't found, inside the frame, with a link back to the stocks", async ({
  page,
}) => {
  await page.goto("/nowhere");

  await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sections", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Stocks" }).click();

  await expect(page).toHaveURL("/");
});
