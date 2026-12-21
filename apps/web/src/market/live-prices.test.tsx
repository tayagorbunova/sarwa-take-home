import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  type DemoClock,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { setupWorker } from "msw/browser";
import type { WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { render, renderHook } from "vitest-browser-react";
import {
  chooseHours,
  setDropConnection,
  setSlowNetwork,
  useDemoSettings,
} from "./demo/demo-settings.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { useConnection, useLatestQuote, useLivePrices } from "./live-prices.ts";
import { formatPrice, parsePrice } from "./price.ts";
import { serverClock } from "./server-clock.ts";
import { STOCK_LIST_KEY, useStockList } from "./stock-list.ts";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const PRICES_AS_OF = Date.UTC(2026, 11, 18, 19, 5);

const DROPPED_AT = Date.UTC(2026, 11, 18, 19, 5, 30);

const RELOADED_AT = Date.UTC(2026, 11, 18, 19, 6);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(async () => {
  serverClock.setState({ fastest: undefined });
  await chooseHours("new-york");
  setDropConnection(false);
  setSlowNetwork(false);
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
  const stocks = useStockList((list) => list.stocks);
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

  await queryClient.refetchQueries({ queryKey: STOCK_LIST_KEY });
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

test("after the demo clock moves back, rows show its prices, not the old live ones", async () => {
  const anHourBack = -60 * 60 * 1000;
  const socketAddresses: string[] = [];

  worker.use(
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, ({ request }) => {
      const demoClock: DemoClock = { clockOffset: anHourBack };

      return new URL(request.url).searchParams.get("state") === "pre-market"
        ? HttpResponse.json(demoClock)
        : HttpResponse.error();
    }),
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const clockOffset = Number(new URL(request.url).searchParams.get("clockOffset"));
      const list: StockList = {
        time: LISTED_AT + clockOffset,
        stocks: [
          {
            ...APPLE,
            quote: appleQuote(clockOffset === 0 ? "100.00" : "90.00", LISTED_AT + clockOffset),
          },
        ],
      };

      return HttpResponse.json(list);
    }),
    stream.addEventListener("connection", ({ client }) => {
      socketAddresses.push(client.url.search);

      client.addEventListener("message", () => {
        if (socketAddresses.length === 1) {
          const quote = appleQuote("101.00", PRICES_AS_OF);
          const message: StreamMessage = { type: "quotes", time: quote.time, quotes: [quote] };
          client.send(JSON.stringify(message));
        }
      });
    }),
  );

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ListedPrices />
    </QueryClientProvider>,
  );
  await expect.element(screen.getByText("$101.00")).toBeVisible();

  await chooseHours("pre-market");

  await expect.element(screen.getByText("$90.00")).toBeVisible();
  expect(socketAddresses.at(-1)).toContain(`clockOffset=${anHourBack}`);
});

test("changing a demo setting reconnects the socket with its new address, without a toast", async () => {
  const socketAddresses: string[] = [];
  let answers = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      socketAddresses.push(client.url.search);

      client.addEventListener("message", () => {
        answers += 1;
        client.send(heartbeat(PRICES_AS_OF));
      });
    }),
  );

  const { result } = await renderConnection();
  await expect.poll(() => answers).toBe(1);

  setSlowNetwork(true);

  await expect.poll(() => answers).toBe(2);
  expect(socketAddresses.at(-1)).toContain("slowNetwork=true");
  expect(result.current).toEqual({ kind: "live" });
});

test("turning off Drop connection reconnects at once, rather than at the next retry, and shows Back online", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let answers = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      if (client.url.searchParams.get("dropConnection") === "true") {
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

  setDropConnection(true);
  await passTime(1000);

  expect(result.current).toMatchObject({ kind: "reconnecting" });

  setDropConnection(false);
  await passTime(0);

  expect(result.current).toEqual({ kind: "back" });
});

test("only the latest hours choice counts, so a slow answer can't move the clock back", async () => {
  const anHourBack = -60 * 60 * 1000;
  const twoHoursBack = -2 * 60 * 60 * 1000;
  let releasePreMarket = () => {};
  const preMarketHeld = new Promise<void>((resolve) => {
    releasePreMarket = resolve;
  });

  worker.use(
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, async ({ request }) => {
      const isPreMarket = new URL(request.url).searchParams.get("state") === "pre-market";

      if (isPreMarket) {
        await preMarketHeld;
      }

      const demoClock: DemoClock = { clockOffset: isPreMarket ? anHourBack : twoHoursBack };

      return HttpResponse.json(demoClock);
    }),
  );

  const slowChoice = chooseHours("pre-market");
  await chooseHours("closed");
  releasePreMarket();
  await slowChoice;

  expect(useDemoSettings.getState()).toMatchObject({ hours: "closed", clockOffset: twoHoursBack });
});

function listAt(price: string, time: number): StockList {
  return { time, stocks: [{ ...APPLE, quote: appleQuote(price, time) }] };
}

test("live prices from before the clock moved stay hidden, even when it moved while the list was off screen", async () => {
  const anHourBack = -60 * 60 * 1000;
  let connections = 0;

  worker.use(
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, () => {
      const demoClock: DemoClock = { clockOffset: anHourBack };

      return HttpResponse.json(demoClock);
    }),
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const isNewYork = new URL(request.url).searchParams.get("clockOffset") === "0";

      return HttpResponse.json(
        isNewYork ? listAt("100.00", LISTED_AT) : listAt("90.00", LISTED_AT + anHourBack),
      );
    }),
    stream.addEventListener("connection", ({ client }) => {
      connections += 1;

      client.addEventListener("message", () => {
        if (connections === 1) {
          const quote = appleQuote("101.00", PRICES_AS_OF);
          const message: StreamMessage = { type: "quotes", time: quote.time, quotes: [quote] };
          client.send(JSON.stringify(message));
        }
      });
    }),
  );

  const queryClient = new QueryClient();
  const firstVisit = await render(
    <QueryClientProvider client={queryClient}>
      <ListedPrices />
    </QueryClientProvider>,
  );
  await expect.element(firstVisit.getByText("$101.00")).toBeVisible();
  await firstVisit.unmount();

  await chooseHours("pre-market");

  const secondVisit = await render(
    <QueryClientProvider client={queryClient}>
      <ListedPrices />
    </QueryClientProvider>,
  );

  await expect.element(secondVisit.getByText("$90.00")).toBeVisible();
});

test("returning to New York time loads the list afresh, rather than showing one cached earlier", async () => {
  let newYorkLoads = 0;
  let releaseSecondLoad = () => {};
  const secondLoadHeld = new Promise<void>((resolve) => {
    releaseSecondLoad = resolve;
  });

  worker.use(
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, () => {
      const demoClock: DemoClock = { clockOffset: -60 * 60 * 1000 };

      return HttpResponse.json(demoClock);
    }),
    http.get(`${API_PREFIX}${STOCKS_PATH}`, async () => {
      newYorkLoads += 1;

      if (newYorkLoads === 2) {
        await secondLoadHeld;
      }

      return HttpResponse.json(listAt(newYorkLoads === 1 ? "100.00" : "105.00", LISTED_AT));
    }),
    stream.addEventListener("connection", () => {}),
  );

  const queryClient = new QueryClient();
  const firstVisit = await render(
    <QueryClientProvider client={queryClient}>
      <ListedPrices />
    </QueryClientProvider>,
  );
  await expect.element(firstVisit.getByText("$100.00")).toBeVisible();
  await firstVisit.unmount();

  await chooseHours("pre-market");
  await chooseHours("new-york");

  const secondVisit = await render(
    <QueryClientProvider client={queryClient}>
      <ListedPrices />
    </QueryClientProvider>,
  );

  await expect.element(secondVisit.getByText("$100.00")).not.toBeInTheDocument();
  releaseSecondLoad();
  await expect.element(secondVisit.getByText("$105.00")).toBeVisible();
});

test("changing another setting during an outage keeps Reconnecting showing", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  let answers = 0;

  worker.use(
    listedApple,
    stream.addEventListener("connection", ({ client }) => {
      if (client.url.searchParams.get("dropConnection") === "true") {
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
  setDropConnection(true);
  await passTime(1000);

  setSlowNetwork(true);
  await passTime(0);

  expect(result.current).toMatchObject({ kind: "reconnecting" });
});

test("setting a demo setting to the value it already has keeps the socket", async () => {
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

  await renderConnection();
  await expect.poll(() => answers).toBe(1);

  setDropConnection(false);
  await chooseHours("new-york");
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(connections).toBe(1);
});

const SERVER_AHEAD_MS = 30_000;

const SERVER_NOW = PRICES_AS_OF + SERVER_AHEAD_MS;

async function passTimeUntil(isDone: () => boolean) {
  while (!isDone()) {
    await passTime(0);
  }
}

function lateHandlers(onSocket: (client: WebSocketHandlerConnection["client"]) => void) {
  return [
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(appleList(SERVER_NOW))),
    stream.addEventListener("connection", ({ client }) => onSocket(client)),
  ];
}

test("a message 3 or more seconds behind the server's clock shows prices running late, until messages come on time again", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "Date", "performance"],
    now: PRICES_AS_OF,
  });
  let socket: WebSocketHandlerConnection["client"] | undefined;

  worker.use(
    ...lateHandlers((client) => {
      socket = client;
    }),
  );

  const { result } = await renderConnection();
  await passTimeUntil(() => socket !== undefined && serverClock.getState().fastest !== undefined);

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

test("lateness waits for the first reading of the server's clock, so a device clock running fast can't show late prices", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: PRICES_AS_OF });
  let socket: WebSocketHandlerConnection["client"] | undefined;
  let releaseList = () => {};
  const listHeld = new Promise<void>((resolve) => {
    releaseList = resolve;
  });

  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, async () => {
      await listHeld;

      return HttpResponse.json(appleList(PRICES_AS_OF));
    }),
    stream.addEventListener("connection", ({ client }) => {
      socket = client;
    }),
  );

  const { result } = await renderConnection();
  await passTimeUntil(() => socket !== undefined);

  socket?.send(heartbeat(PRICES_AS_OF - 8000));
  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });

  releaseList();
});

test("a lost socket stops showing late prices, since nothing is arriving late any more", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "Date", "performance"],
    now: PRICES_AS_OF,
  });
  let socket: WebSocketHandlerConnection["client"] | undefined;

  worker.use(
    ...lateHandlers((client) => {
      socket = client;
    }),
  );

  const { result } = await renderConnection();
  await passTimeUntil(() => socket !== undefined && serverClock.getState().fastest !== undefined);
  socket?.send(heartbeat(SERVER_NOW - 8000));
  await passTime(0);

  socket?.close();
  await passTime(0);

  expect(result.current).toEqual({ kind: "live" });
});
