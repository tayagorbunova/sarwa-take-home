import { expect, type Page, test } from "@playwright/test";

const QUIET_SPELL_MS = 3000;

async function openDemo(page: Page) {
  await page.getByRole("button", { name: "Demo settings" }).click();

  return page.getByRole("dialog", { name: "Demo" });
}

const PRICES_MOVE_MS = 10_000;

function stockRows(page: Page) {
  return page.getByRole("main").getByRole("listitem");
}

async function listedPrices(page: Page) {
  return stockRows(page).allTextContents();
}

async function chooseHours(page: Page, hours: string, status: RegExp) {
  const demo = await openDemo(page);
  await demo.getByRole("radio", { name: hours }).click();
  await page.keyboard.press("Escape");

  await expect(page.getByRole("region", { name: "Market status" }).getByRole("status")).toHaveText(
    status,
  );
  await expect(stockRows(page).filter({ hasText: "Apple" })).toBeVisible();
}

test("prices move when the app opens, and choosing Closed stops them", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Market status" }).getByRole("status")).toHaveText(
    /Market open/,
  );
  await expect(stockRows(page).filter({ hasText: "Apple" })).toBeVisible();
  const moving = await listedPrices(page);

  await expect.poll(() => listedPrices(page), { timeout: PRICES_MOVE_MS }).not.toEqual(moving);

  await chooseHours(page, "Closed", /Market closed|Closed for/);
  const before = await listedPrices(page);
  await page.waitForTimeout(QUIET_SPELL_MS);

  expect(await listedPrices(page)).toEqual(before);
});

test("the stock list still opens when the demo clock never answers", async ({ page }) => {
  await page.route("**/api/demo-clock?*", () => new Promise(() => {}));
  await page.goto("/", { waitUntil: "commit" });

  await expect(stockRows(page).filter({ hasText: "Apple" })).toBeVisible();
});
