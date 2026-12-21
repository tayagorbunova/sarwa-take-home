import { expect, type Page, test } from "@playwright/test";

const APPLE_YEAR = "/stocks/AAPL?period=1Y";

function readout(page: Page) {
  return page.getByRole("main");
}

function chart(page: Page) {
  return page.getByRole("slider", { name: /^Apple price chart/ });
}

async function chartArea(page: Page) {
  const box = await chart(page).locator("..").boundingBox();

  if (box === null) {
    throw new Error("The chart isn't on screen");
  }

  return box;
}

test("opening a stock and switching the period updates the address", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Apple" }).click();
  await expect(page).toHaveURL(/\/stocks\/AAPL$/);

  await page.getByRole("radio", { name: "1Y" }).click();
  await expect(page).toHaveURL(/\/stocks\/AAPL\?period=1Y$/);

  await page.reload();
  await expect(page.getByRole("radio", { name: "1Y" })).toBeChecked();
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap on the chart keeps its point until a tap outside it", async ({ page }) => {
    await page.goto(APPLE_YEAR);
    const pastYear = readout(page).getByText("Past year", { exact: true });
    await expect(pastYear).toBeVisible();
    const area = await chartArea(page);

    await page.touchscreen.tap(area.x + area.width * 0.3, area.y + area.height / 2);
    await expect(pastYear).toBeHidden();

    await page.touchscreen.tap(area.x + area.width / 2, area.y - 40);
    await expect(pastYear).toBeVisible();
  });

  test("lifting the finger after dragging across the chart lets go of the point", async ({
    page,
  }) => {
    await page.goto(APPLE_YEAR);
    const pastYear = readout(page).getByText("Past year", { exact: true });
    await expect(pastYear).toBeVisible();
    const area = await chartArea(page);
    const y = area.y + area.height / 2;
    const touch = await page.context().newCDPSession(page);

    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: area.x + area.width * 0.2, y }],
    });
    for (const share of [0.3, 0.4, 0.5, 0.6]) {
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: area.x + area.width * share, y }],
      });
    }
    await expect(pastYear).toBeHidden();

    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    await expect(pastYear).toBeVisible();
  });
});
