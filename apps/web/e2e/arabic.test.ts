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

test("an Arabic page writes times in Arabic with Western digits, and prices as Sarwa does", async ({
  page,
}) => {
  await page.goto("/ar");
  const status = page.getByRole("region", { name: "حالة السوق" });
  const apple = page.getByRole("listitem").filter({ hasText: "Apple" });

  await expect(status.locator("time").first()).toHaveText(/^\d{1,2}:\d{2} [صم]$/);
  await expect(apple.getByText(/^\$\d+\.\d{2}$/)).toBeVisible();
});

test("an Arabic page has an Arabic title", async ({ page }) => {
  await page.goto("/ar");

  await expect(page).toHaveTitle("مهمة ثروة المنزلية");
});

test("an unknown Arabic address says the page wasn't found, in Arabic", async ({ page }) => {
  await page.goto("/ar/nowhere");

  await expect(page.getByRole("heading", { name: "الصفحة غير موجودة", level: 1 })).toBeVisible();
});

test("the language switch opens the same page in Arabic, with its chart settings", async ({
  page,
}) => {
  await page.goto("/stocks/AAPL?period=1W");

  await page.getByRole("link", { name: "العربية" }).click();

  await expect(page).toHaveURL(/\/ar\/stocks\/AAPL\?period=1W$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

test("the language switch on an Arabic page opens the same page in English", async ({ page }) => {
  await page.goto("/ar/stocks/AAPL");

  await page.getByRole("link", { name: "English" }).click();

  await expect(page).toHaveURL(/\/stocks\/AAPL$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the bottom bar's language switch opens the same page in Arabic", async ({ page }) => {
    await page.goto("/stocks/AAPL");

    await page.getByRole("link", { name: "العربية" }).click();

    await expect(page).toHaveURL(/\/ar\/stocks\/AAPL$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });
});

test("an Arabic page shows a change's sign in front of its number, as Google Finance does", async ({
  page,
}) => {
  await page.goto("/ar");
  const change = page
    .getByText(/^[+-]\$?[\d,]+\.\d{2}/)
    .filter({ visible: true })
    .first();

  const signIsBeforeNumber = await change.evaluate((element) => {
    const text = element.firstChild as Text;
    const sign = document.createRange();
    const digit = document.createRange();
    sign.setStart(text, 0);
    sign.setEnd(text, 1);
    digit.setStart(text, 1);
    digit.setEnd(text, 2);
    return sign.getBoundingClientRect().left < digit.getBoundingClientRect().left;
  });

  expect(signIsBeforeNumber).toBe(true);
});

test("an Arabic chart writes its dates day first, reading right to left", async ({ page }) => {
  await page.goto("/ar/stocks/AAPL?period=1M");
  const date = page
    .locator("svg text")
    .filter({ hasText: /\d{1,2} \p{Script=Arabic}+/u })
    .first();

  const dayIsOnTheRight = await date.evaluate((element) => {
    const text = element as SVGTextElement;
    const label = text.textContent ?? "";
    const day = label.search(/\d/);
    const month = label.search(/\p{Script=Arabic}/u);
    return text.getExtentOfChar(day).x > text.getExtentOfChar(month).x;
  });

  expect(dayIsOnTheRight).toBe(true);
});

test("an Arabic candle box puts each name to the right of its price", async ({ page }) => {
  await page.goto("/ar/stocks/AAPL?period=1M&chart=candles");
  const chart = page.getByRole("slider");
  const box = (await chart.locator("..").boundingBox())!;

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const open = page.getByText("الافتتاح", { exact: true });
  const nameBox = (await open.boundingBox())!;
  const priceBox = (await open.locator("xpath=following-sibling::*[1]").boundingBox())!;

  expect(nameBox.x).toBeGreaterThan(priceBox.x);
});

test("an Arabic page marks stock names and symbols as English, so screen readers say them in English", async ({
  page,
}) => {
  await page.goto("/ar");
  const row = page.getByRole("listitem").filter({ hasText: "Apple" });
  const languageOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang");

  expect(await row.getByText("Apple", { exact: true }).evaluate(languageOf)).toBe("en");
  expect(await row.getByText("AAPL", { exact: true }).evaluate(languageOf)).toBe("en");

  await page.getByRole("link", { name: "Apple" }).click();

  expect(await page.getByRole("heading", { name: "Apple", level: 1 }).evaluate(languageOf)).toBe(
    "en",
  );
  expect(await page.getByText("AAPL", { exact: true }).evaluate(languageOf)).toBe("en");
});

test("an Arabic watchlist toast marks the stock's name as English", async ({ page }) => {
  await page.goto("/ar");
  const star = page.getByRole("button", { name: "مراقبة Apple" });
  const languageOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang");

  await star.click();
  await star.click();
  const toast = page.getByRole("region").filter({ hasText: "أُزيل من قائمة المراقبة" });

  expect(await toast.getByText("Apple", { exact: true }).evaluate(languageOf)).toBe("en");
});

function periodIsAfterWord(element: Element) {
  const text = element.firstChild as Text;
  const start = text.data.indexOf("NOPE.");
  const letter = document.createRange();
  const period = document.createRange();
  letter.setStart(text, start);
  letter.setEnd(text, start + 1);
  period.setStart(text, start + 4);
  period.setEnd(text, start + 5);
  return period.getBoundingClientRect().left > letter.getBoundingClientRect().left;
}

test("an unknown symbol on an Arabic page keeps its period after it, as it was typed", async ({
  page,
}) => {
  await page.goto("/ar/stocks/NOPE.");
  const detail = page.getByRole("paragraph").filter({ hasText: "NOPE." });

  expect(await detail.evaluate(periodIsAfterWord)).toBe(true);
});

test("an Arabic search with no match keeps the query's period after it, as it was typed", async ({
  page,
}) => {
  await page.goto("/ar");

  await page.getByRole("searchbox").fill("NOPE.");
  const message = page.getByRole("paragraph").filter({ hasText: "NOPE." });

  expect(await message.evaluate(periodIsAfterWord)).toBe(true);
});
