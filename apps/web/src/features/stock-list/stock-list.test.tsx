import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useLivePrices } from "@/market/live-prices.ts";
import { LiveStockList } from "./live-stock-list.tsx";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: "error" });
});

afterEach(() => {
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

function quote(symbol: string, price: string, time: number, previousClose = "99.00"): Quote {
  return {
    symbol,
    price,
    time,
    session: "regular",
    regularSession: {
      date: "2026-12-18",
      open: "99.00",
      high: "103.00",
      low: "98.00",
      close: null,
      previousClose,
      volume: 1_000_000,
    },
  };
}

function listed(symbol: string, name: string): Stock {
  return { symbol, name, quote: quote(symbol, "100.00", LISTED_AT), trend: [] };
}

const stocks = http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
  HttpResponse.json({
    time: LISTED_AT,
    stocks: [listed("AAPL", "Apple"), listed("MSFT", "Microsoft")],
  }),
);

const failingStocks = http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
  HttpResponse.json(null, { status: 500 }),
);

function LivePage() {
  useLivePrices();

  return <LiveStockList />;
}

test("search matches any part of a name, but only the start of a symbol", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveStockList />
    </QueryClientProvider>,
  );
  const search = screen.getByRole("searchbox", { name: "Search stocks" });

  await search.fill("soft");
  await expect.element(screen.getByText("Microsoft")).toBeVisible();
  await expect.element(screen.getByText("Apple")).not.toBeInTheDocument();

  await search.fill("aap");
  await expect.element(screen.getByText("Apple")).toBeVisible();
  await expect.element(screen.getByText("Microsoft")).not.toBeInTheDocument();

  await search.fill("sft");
  await expect.element(screen.getByRole("listitem")).not.toBeInTheDocument();
});

test("a row's price and change follow the price the server sends", async () => {
  await page.viewport(1024, 768);
  worker.use(
    stocks,
    stream.addEventListener("connection", ({ client }) => {
      client.addEventListener("message", () => {
        const update = quote("AAPL", "101.00", LISTED_AT + 1, "98.00");
        const message: StreamMessage = { type: "quotes", time: update.time, quotes: [update] };

        client.send(JSON.stringify(message));
      });
    }),
  );

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LivePage />
    </QueryClientProvider>,
  );
  const apple = screen.getByRole("listitem").filter({ hasText: "Apple" });

  await expect.element(apple.getByText("$101.00")).toBeVisible();
  await expect.element(apple.getByText("+$3.00 (+3.06%)")).toBeVisible();
});

test("under 26rem wide, a row shows its change as a percent only", async () => {
  await page.viewport(375, 812);
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveStockList />
    </QueryClientProvider>,
  );
  const apple = screen.getByRole("listitem").filter({ hasText: "Apple" });

  await expect.element(apple.getByText("+1.01%")).toBeVisible();
  await expect.element(apple.getByText("+$1.00 (+1.01%)")).not.toBeVisible();
});

test("the status element is on the page and empty before its first message, so screen readers announce it", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveStockList />
    </QueryClientProvider>,
  );
  const status = screen.getByRole("status");
  const first = status.element();

  expect(first).toBeEmptyDOMElement();
  await expect.element(status).toHaveTextContent("2 stocks");
  expect(status.element()).toBe(first);
});

test("screen readers hear how many stocks show once the list loads", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveStockList />
    </QueryClientProvider>,
  );

  await expect.element(screen.getByRole("status")).toHaveTextContent("2 stocks");
});

test("a second failure in a row changes the status text, so VoiceOver reads it again", async () => {
  worker.use(failingStocks);

  const screen = await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LiveStockList />
    </QueryClientProvider>,
  );
  const status = screen.getByRole("status");

  await expect.element(status).toHaveTextContent("Couldn’t load stocks");
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.poll(() => status.element().textContent).toBe("Couldn’t load stocks\u00A0");
});

test("Try again moves focus to the heading, so focus isn't lost when the button goes", async () => {
  worker.use(failingStocks);

  const screen = await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LiveStockList />
    </QueryClientProvider>,
  );

  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.element(screen.getByRole("heading", { name: "Stocks" })).toHaveFocus();
});

test("focus moves to the heading when a reload the user didn't start replaces Try again", async () => {
  worker.use(failingStocks);

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <LiveStockList />
    </QueryClientProvider>,
  );
  const tryAgain = screen.getByRole("button", { name: "Try again" });

  await expect.element(tryAgain).toBeVisible();
  tryAgain.element().focus();
  await queryClient.refetchQueries();

  await expect.element(screen.getByRole("heading", { name: "Stocks" })).toHaveFocus();
});
