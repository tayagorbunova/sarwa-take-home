import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useLatestQuote, useLivePrices } from "./live-prices.ts";
import { formatPrice, parsePrice } from "./price.ts";
import { stockListQuery } from "./stock-list.ts";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: "error" });
});

afterEach(() => {
  worker.resetHandlers();
  vi.useRealTimers();
});

afterAll(async () => {
  await worker.stop();
});

function appleQuote(price: string, time: number): Quote {
  return {
    symbol: "AAPL",
    price,
    time,
    session: "regular",
    regularSession: {
      date: "2026-12-18",
      open: "99.00",
      high: "103.00",
      low: "98.00",
      close: null,
      previousClose: "99.00",
      volume: 1_000_000,
    },
  };
}

const APPLE: Stock = {
  symbol: "AAPL",
  name: "Apple",
  quote: appleQuote("100.00", LISTED_AT),
  trend: [],
};

function LatestPrice({ quote }: { quote: Quote }) {
  const latest = useLatestQuote(quote);

  return <p>{formatPrice(parsePrice(latest.price))}</p>;
}

function ListedPrices() {
  const stocks = useQuery(stockListQuery);
  useLivePrices();

  return stocks.data?.map((stock) => <LatestPrice key={stock.symbol} quote={stock.quote} />);
}

test("after reconnecting, prices catch up and the list loads again", async () => {
  let listLoads = 0;
  let connections = 0;

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => {
      listLoads += 1;

      return HttpResponse.json([APPLE]);
    }),
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      const quote = appleQuote(connections === 1 ? "101.00" : "102.00", LISTED_AT + connections);

      client.addEventListener("message", () => {
        const message: StreamMessage = { type: "quotes", time: quote.time, quotes: [quote] };
        client.send(JSON.stringify(message));
      });
    }),
  );

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ListedPrices />
    </QueryClientProvider>,
  );
  await expect.element(screen.getByText("$101.00")).toBeVisible();

  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

  for (const client of stream.clients) {
    client.close();
  }

  await vi.advanceTimersByTimeAsync(1100);

  await expect.element(screen.getByText("$102.00")).toBeVisible();
  await expect.poll(() => listLoads).toBe(2);
});
