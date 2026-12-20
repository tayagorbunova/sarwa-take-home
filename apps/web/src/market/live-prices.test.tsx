import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { setupWorker } from "msw/browser";
import type { WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { render, renderHook } from "vitest-browser-react";
import { useConnection, useLatestQuote, useLivePrices } from "./live-prices.ts";
import { formatPrice, parsePrice } from "./price.ts";
import { stockListQuery } from "./stock-list.ts";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const PRICES_AS_OF = Date.UTC(2026, 11, 18, 19, 5);

const DROPPED_AT = Date.UTC(2026, 11, 18, 19, 5, 30);

const RELOADED_AT = Date.UTC(2026, 11, 18, 19, 6);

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

const APPLE: Stock = {
  symbol: "AAPL",
  name: "Apple",
  quote: appleQuote("100.00", LISTED_AT),
  trend: [],
};

function appleList(time: number): StockList {
  return { time, stocks: [APPLE] };
}

const listedApple = http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
  HttpResponse.json(appleList(LISTED_AT)),
);

function heartbeat(time: number) {
  const message: StreamMessage = { type: "heartbeat", time };

  return JSON.stringify(message);
}

function useLiveConnection() {
  useLivePrices();

  return useConnection();
}

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function renderConnection(queryClient = new QueryClient()) {
  return renderHook(useLiveConnection, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

function LatestPrice({ quote }: { quote: Quote }) {
  const latest = useLatestQuote(quote);

  return <p>{formatPrice(parsePrice(latest.price))}</p>;
}

function ListedPrices() {
  const stocks = useQuery({ ...stockListQuery, select: (list) => list.stocks });
  useLivePrices();

  return stocks.data?.map((stock) => <LatestPrice key={stock.symbol} quote={stock.quote} />);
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

  for (const socket of sockets) {
    socket.close();
  }

  await vi.advanceTimersByTimeAsync(1100);

  await expect.element(screen.getByText("$102.00")).toBeVisible();
  await expect.poll(() => listLoads).toBe(2);
});

test("a drop shows reconnecting once the first retry fails, with prices as of the last message, then back for 5 seconds", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let connections = 0;
  let answers = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);

      if (connections === 2) {
        client.close();
      }

      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
    }),
  );

  const { result } = await renderConnection();
  await expect.poll(() => answers).toBe(1);
  vi.setSystemTime(DROPPED_AT);

  for (const socket of sockets) {
    socket.close();
  }

  await passTime(1000);

  expect(result.current).toEqual({
    kind: "reconnecting",
    asOf: PRICES_AS_OF,
    retry: { kind: "waiting", at: DROPPED_AT + 3000 },
  });

  await passTime(2000);

  expect(result.current).toEqual({ kind: "back" });

  await passTime(5000);

  expect(result.current).toEqual({ kind: "live" });
});

test("while down, prices are as of the list's reload when it came after the last live message, since the list brings prices too", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let listLoads = 0;
  let connections = 0;
  let answers = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => {
      listLoads += 1;

      return HttpResponse.json(appleList(listLoads === 1 ? LISTED_AT : RELOADED_AT));
    }),
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);

      if (connections > 1) {
        client.close();
      }

      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
    }),
  );

  const queryClient = new QueryClient();
  const { result } = await renderConnection(queryClient);
  await expect.poll(() => answers).toBe(1);
  vi.setSystemTime(DROPPED_AT);

  for (const socket of sockets) {
    socket.close();
  }

  await passTime(1000);

  expect(result.current).toMatchObject({ kind: "reconnecting", asOf: PRICES_AS_OF });

  await queryClient.refetchQueries({ queryKey: stockListQuery.queryKey });
  await passTime(0);

  expect(result.current).toMatchObject({ kind: "reconnecting", asOf: RELOADED_AT });
});

test("leaving the page during a drop clears it, so coming back doesn't flash the old toast", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const queryClient = new QueryClient();
  let connections = 0;
  let answers = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);

      if (connections === 2) {
        client.close();
      }

      client.addEventListener("message", () => {
        answers += 1;
      });
    }),
  );

  const page = await renderConnection(queryClient);
  await expect.poll(() => answers).toBe(1);

  for (const socket of sockets) {
    socket.close();
  }

  await passTime(1000);

  expect(page.result.current).toMatchObject({ kind: "reconnecting" });

  await page.unmount();
  const { result } = await renderHook(useConnection, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });

  expect(result.current).toEqual({ kind: "live" });
});

test("a drop that the first retry repairs shows nothing, not even back, so a server restart doesn't flash two toasts", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let answers = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      sockets.push(client);
      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
    }),
  );

  const { result } = await renderConnection();
  await expect.poll(() => answers).toBe(1);

  for (const socket of sockets) {
    socket.close();
  }

  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });

  await passTime(1000);
  await expect.poll(() => answers).toBe(2);
  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });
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

test("leaving for the back/forward cache closes the socket, and coming back opens exactly one", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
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

  window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
  await passTime(2000);

  expect(closes).toBe(1);
  expect(connections).toBe(1);

  window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  await passTime(2000);

  expect(connections).toBe(2);
  expect(closes).toBe(1);
});

test("an online event while the socket is healthy keeps that socket instead of opening a second", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  let connections = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", () => {
      connections += 1;
    }),
  );

  await renderConnection();
  await expect.poll(() => connections).toBe(1);

  window.dispatchEvent(new Event("online"));
  await passTime(2000);

  expect(connections).toBe(1);
});

test("leaving for the back/forward cache during a retry's wait cancels the retry", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let connections = 0;
  const sockets: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;
      sockets.push(client);
    }),
  );

  await renderConnection();
  await expect.poll(() => connections).toBe(1);

  for (const socket of sockets) {
    socket.close();
  }

  await passTime(0);
  window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
  await passTime(5000);

  expect(connections).toBe(1);
});
