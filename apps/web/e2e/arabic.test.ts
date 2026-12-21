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

test("an Arabic page writes times in Arabic with Western digits, and prices as Sarwa does", async ({
  page,
}) => {
  await page.goto("/ar");
  const status = page.getByRole("region", { name: "حالة السوق" });
  const apple = page.getByRole("listitem").filter({ hasText: "Apple" });

  await expect(status.locator("time").first()).toHaveText(/^\d{1,2}:\d{2} [صم]$/);
  await expect(apple.getByText(/^\$\d+\.\d{2}$/)).toBeVisible();
});

test("the language switch opens the same page in Arabic, with its chart settings", async ({
  page,
}) => {
  await page.goto("/stocks/AAPL?period=1W");

  await page.getByRole("link", { name: "العربية" }).click();

  await expect(page).toHaveURL(/\/ar\/stocks\/AAPL\?period=1W$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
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
