import { expect, test } from "@playwright/test";
import { API_PREFIX, STREAM_PATH, type StreamMessage } from "@sarwa-take-home/contracts";

function withApplePrice(message: string | Buffer) {
  const parsed = JSON.parse(String(message)) as StreamMessage;

  if (parsed.type !== "quotes") {
    return message;
  }

  const quotes = parsed.quotes.map((quote) =>
    quote.symbol === "AAPL"
      ? {
          ...quote,
          price: "123.45",
          regularSession: { ...quote.regularSession, previousClose: "100.00" },
        }
      : quote,
  );

  return JSON.stringify({ ...parsed, quotes });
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

  await page.goto("/");
  const apple = page.getByRole("listitem").filter({ hasText: "Apple" });

  await expect(apple.getByText("$123.45")).toBeVisible();
  await expect(apple.getByText("+$23.45 (+23.45%)")).toBeVisible();
});
