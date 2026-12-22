import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { setupWorker } from "msw/browser";
import type { WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { render, renderHook } from "vitest-browser-react";
import { useConnection, useLatestQuote, usePriceStream } from "./live-prices.ts";
import { formatPrice, toCents } from "./price.ts";
import { useServerClock } from "./server-clock.ts";
import { useStockPages } from "./stocks.ts";
import { useSubscription } from "./stream-subscriptions.ts";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const PRICES_AS_OF = Date.UTC(2026, 11, 18, 19, 5);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: "error" });
});

afterEach(() => {
  worker.resetHandlers();
  vi.useRealTimers();
  vi.restoreAllMocks();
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

function appleList(time: number): StockList {
  return {
    time,
    stocks: [
      {
        symbol: "AAPL",
        name: "Apple",
        quote: appleQuote("100.00", LISTED_AT),
        trend: { startPrice: "99.00", start: 0, step: 900_000, end: 0, prices: [] },
      },
    ],
    total: 1,
    nextCursor: null,
  };
}

const listedApple = http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
  HttpResponse.json(appleList(LISTED_AT)),
);

function heartbeat(time: number) {
  const message: StreamMessage = { type: "heartbeat", time };

  return JSON.stringify(message);
}

function useLiveConnection() {
  useStockPages("");
  usePriceStream();
  useSubscription("AAPL", { channel: "trades" });

  return useConnection({ openSymbol: undefined, query: "" });
}

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

function Queries({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

async function renderConnection() {
  return renderHook(useLiveConnection, { wrapper: Queries });
}

function LatestPrice({ quote }: { quote: Quote }) {
  useSubscription(quote.symbol, { channel: "trades" });
  const latest = useLatestQuote(quote);

  return <p>{formatPrice(toCents(latest.price))}</p>;
}

function ListedPrices() {
  const list = useStockPages("").data;
  usePriceStream();

  return list?.stocks.map((stock) => <LatestPrice key={stock.symbol} quote={stock.quote} />);
}

test("after reconnecting, prices catch up and the list loads again", async () => {
  let listLoads = 0;
  let connections = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => {
      listLoads += 1;

      return HttpResponse.json(appleList(LISTED_AT));
    }),
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);
      const quote = appleQuote(connections === 1 ? "101.00" : "102.00", LISTED_AT + connections);

      client.addEventListener("message", () => {
        const message: StreamMessage = { type: "trades", time: quote.time, trades: [quote] };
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

  for (const socket of sockets) {
    socket.close();
  }

  await vi.advanceTimersByTimeAsync(1100);

  await expect.element(screen.getByText("$102.00")).toBeVisible();
  await expect.poll(() => listLoads).toBe(2);
});

test("a socket that goes 5 seconds without a message is replaced, so a silent drop can't pass for a quiet market", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let connections = 0;
  let answers = 0;
  let closes = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);
      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
      client.addEventListener("close", () => {
        closes += 1;
      });
    }),
  );

  await renderConnection();
  await expect.poll(() => answers).toBe(1);
  await passTime(4000);

  for (const socket of sockets) {
    socket.send(heartbeat(PRICES_AS_OF + 4000));
  }

  await passTime(4000);

  expect(connections).toBe(1);

  await passTime(2000);

  expect(connections).toBe(2);
  expect(closes).toBe(1);
});

test("going offline shows offline, and reconnects as soon as the browser is back online", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const onLine = vi.spyOn(navigator, "onLine", "get");
  let connections = 0;
  let answers = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
    }),
  );

  const { result } = await renderConnection();
  await expect.poll(() => answers).toBe(1);

  onLine.mockReturnValue(false);
  window.dispatchEvent(new Event("offline"));
  await passTime(1000);

  expect(result.current).toEqual({ kind: "offline", asOf: PRICES_AS_OF });

  await passTime(60_000);

  expect(connections).toBe(1);

  onLine.mockReturnValue(true);
  window.dispatchEvent(new Event("online"));
  await passTime(0);

  expect(connections).toBe(2);
  expect(result.current).toEqual({ kind: "back" });
});

function showPage(visibility: "visible" | "hidden") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visibility);
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

test("a tab hidden for a minute closes its socket, and coming back subscribes on a new one with no toast", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  let connections = 0;
  let closes = 0;
  let subscribes = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      client.addEventListener("message", () => {
        subscribes += 1;
      });
      client.addEventListener("close", () => {
        closes += 1;
      });
    }),
  );

  const { result } = await renderConnection();
  await expect.poll(() => subscribes).toBe(1);

  showPage("hidden");
  await passTime(59_000);

  expect(closes).toBe(0);

  await passTime(1000);

  expect(closes).toBe(1);

  window.dispatchEvent(new Event("online"));
  await passTime(60_000);

  expect(connections).toBe(1);

  showPage("visible");
  await passTime(0);

  expect(connections).toBe(2);
  expect(subscribes).toBe(2);
  expect(result.current).toEqual({ kind: "live" });
});

test("a quick look at another tab keeps the socket open", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  let connections = 0;
  let closes = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      client.addEventListener("close", () => {
        closes += 1;
      });
    }),
  );

  await renderConnection();
  await expect.poll(() => connections).toBe(1);

  showPage("hidden");
  await passTime(30_000);
  showPage("visible");
  await passTime(60_000);

  expect(closes).toBe(0);
  expect(connections).toBe(1);
});

const SERVER_AHEAD_MS = 30_000;

const SERVER_NOW = PRICES_AS_OF + SERVER_AHEAD_MS;

async function passTimeUntil(isDone: () => boolean) {
  while (!isDone()) {
    await passTime(0);
  }
}

test("a message 3 or more seconds behind the server's clock shows prices running late, until messages come on time again", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "Date", "performance"],
    now: PRICES_AS_OF,
  });
  let socket: WebSocketHandlerConnection["client"] | undefined;

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(appleList(SERVER_NOW))),
    stream.addEventListener("connection", ({ client }) => {
      socket = client;
    }),
  );

  const { result } = await renderConnection();
  await passTimeUntil(
    () => socket !== undefined && useServerClock.getState().fastest !== undefined,
  );

  socket?.send(heartbeat(SERVER_NOW - 8000));
  await passTime(0);

  expect(result.current).toEqual({ kind: "late", secondsBehind: 8 });

  socket?.send(heartbeat(SERVER_NOW - 2000));
  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });

  socket?.send(heartbeat(SERVER_NOW - 3000));
  await passTime(0);

  expect(result.current).toEqual({ kind: "late", secondsBehind: 3 });

  socket?.send(heartbeat(SERVER_NOW));
  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });
});
