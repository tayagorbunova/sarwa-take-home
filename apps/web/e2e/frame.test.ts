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
