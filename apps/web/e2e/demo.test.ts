import { expect, type Page, test } from "@playwright/test";

const HINT_WAIT_MS = 3000;

const QUIET_SPELL_MS = 3000;

const HINT = "See the app at other market hours, or with a dropped or slow connection.";

async function openDemo(page: Page) {
  await page.getByRole("button", { name: "Demo" }).click();

  return page.getByRole("dialog", { name: "Demo" });
}

const PRICES_MOVE_MS = 10_000;

function stockRows(page: Page) {
  return page.getByRole("main").getByRole("listitem");
}

async function listedPrices(page: Page) {
  return stockRows(page).allInnerTexts();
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

test("choosing Closed stops price updates", async ({ page }) => {
  await page.goto("/");
  await chooseHours(page, "Regular", /Market open/);
  const moving = await listedPrices(page);

  await expect.poll(() => listedPrices(page), { timeout: PRICES_MOVE_MS }).not.toEqual(moving);

  await chooseHours(page, "Closed", /Market closed|Closed for/);
  const before = await listedPrices(page);
  await page.waitForTimeout(QUIET_SPELL_MS);

  expect(await listedPrices(page)).toEqual(before);
});

test("dropping the connection shows reconnecting, then live again", async ({ page }) => {
  await page.goto("/");
  await expect(stockRows(page).filter({ hasText: "Apple" })).toBeVisible();

  const demo = await openDemo(page);
  await demo.getByRole("switch", { name: "Drop connection" }).click();

  await expect(page.getByRole("dialog", { name: "Connection lost" })).toBeVisible();

  await demo.getByRole("switch", { name: "Drop connection" }).click();

  await expect(page.getByRole("dialog", { name: "Back online" })).toBeVisible();
});

test("Got it keeps the hint away after a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Got it" }).click();

  await expect(page.getByText(HINT)).toBeHidden();

  await page.reload();
  await expect(stockRows(page).filter({ hasText: "Apple" })).toBeVisible();
  await page.waitForTimeout(HINT_WAIT_MS);

  await expect(page.getByText(HINT)).toBeHidden();
});
