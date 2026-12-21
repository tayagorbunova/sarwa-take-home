import { expect, test } from "@playwright/test";
import {
  API_PREFIX,
  STOCKS_PATH,
  type StockList,
  STREAM_PATH,
  type StreamMessage,
} from "@sarwa-take-home/contracts";

declare global {
  interface Window {
    layoutShift?: number;
  }
}

function withApplePrice(message: string | Buffer) {
  const parsed = JSON.parse(String(message)) as StreamMessage;

  if (parsed.type !== "trades") {
    return message;
  }

  const trades = parsed.trades.map((trade) =>
    trade.symbol === "AAPL" ? { ...trade, price: "123.45" } : trade,
  );

  return JSON.stringify({ ...parsed, trades });
}

function withAppleStartPrice(list: StockList): StockList {
  const stocks = list.stocks.map((stock) =>
    stock.symbol === "AAPL"
      ? {
          ...stock,
          trend: { ...stock.trend, startPrice: "100.00" },
        }
      : stock,
  );

  return { ...list, stocks };
}

test("the list shows live prices", async ({ page }) => {
  await page.routeWebSocket(
    (url) => url.pathname === `${API_PREFIX}${STREAM_PATH}`,
    (socket) => {
      const server = socket.connectToServer();

      server.onMessage((message) => {
        socket.send(withApplePrice(message));
      });
    },
  );

  await page.route(
    (url) => url.pathname === `${API_PREFIX}${STOCKS_PATH}`,
    async (route) => {
      const response = await route.fetch();
      const list = (await response.json()) as StockList;

      await route.fulfill({ response, json: withAppleStartPrice(list) });
    },
  );

  await page.goto("/");
  const apple = page.getByRole("listitem").filter({ hasText: "Apple" });

  await expect(apple.getByText("$123.45")).toBeVisible();
  await expect(apple.getByText("+$23.45 (+23.45%)")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the page stays still while the list and the market status load", async ({ page }) => {
    const { promise: answered, resolve: answer } = Promise.withResolvers<void>();

    await page.addInitScript(() => {
      new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries()) {
          const { value } = entry as PerformanceEntry & { value: number };
          window.layoutShift = (window.layoutShift ?? 0) + value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.route(
      (url) => url.pathname === `${API_PREFIX}${STOCKS_PATH}`,
      async (route) => {
        await answered;
        await route.continue();
      },
    );

    await page.goto("/ar");
    await expect(
      page.getByRole("region", { name: "حالة السوق" }).getByRole("status"),
    ).not.toBeEmpty();
    answer();
    await expect(page.getByRole("link", { name: "Apple" })).toBeVisible();

    expect(await page.evaluate(() => window.layoutShift ?? 0)).toBeLessThan(0.01);
  });
});
