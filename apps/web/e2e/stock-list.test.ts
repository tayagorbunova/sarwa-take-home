import { expect, test } from "@playwright/test";
import {
  API_PREFIX,
  STOCKS_PATH,
  type StockList,
  STREAM_PATH,
  type StreamMessage,
} from "@sarwa-take-home/contracts";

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

function withApplePreviousClose(list: StockList): StockList {
  const stocks = list.stocks.map((stock) =>
    stock.symbol === "AAPL"
      ? {
          ...stock,
          quote: {
            ...stock.quote,
            regularSession: { ...stock.quote.regularSession, previousClose: "100.00" },
          },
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

      await route.fulfill({ response, json: withApplePreviousClose(list) });
    },
  );

  await page.goto("/");
  const apple = page.getByRole("listitem").filter({ hasText: "Apple" });

  await expect(apple.getByText("$123.45")).toBeVisible();
  await expect(apple.getByText("+$23.45 (+23.45%)")).toBeVisible();
});
