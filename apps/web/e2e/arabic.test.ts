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
