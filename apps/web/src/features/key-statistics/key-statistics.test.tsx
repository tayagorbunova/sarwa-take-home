import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type StockList,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import type { WebSocketHandlerConnection } from "msw";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { render } from "vitest-browser-react";
import { useLivePrices } from "@/market/live-prices.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { LiveKeyStatistics } from "./live-key-statistics.tsx";

const FRIDAY_AFTERNOON = Date.UTC(2026, 11, 18, 19, 5);

const ANNOUNCEMENT_SETTLED_MS = 1000;

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FRIDAY_AFTERNOON);
});

afterEach(() => {
  vi.useRealTimers();
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

type SessionParts = Partial<Quote["regularSession"]>;

function appleQuote(time: number, session: SessionParts = {}): Quote {
  return {
    symbol: "AAPL",
    price: "337.76",
    time,
    session: "regular",
    regularSession: {
      date: "2026-12-18",
      open: "331.72",
      high: "338.80",
      low: "326.33",
      close: null,
      previousClose: "328.73",
      volume: 30_810_000,
      ...session,
    },
  };
}

function serveApple(quote: Quote) {
  const list: StockList = {
    time: quote.time,
    stocks: [{ symbol: "AAPL", name: "Apple", quote, trend: [] }],
  };

  worker.use(http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(list)));
}

function serveStatistics() {
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/statistics`, () =>
      HttpResponse.json({ symbol: "AAPL", fiftyTwoWeekRange: { low: "243.42", high: "360.83" } }),
    ),
  );
}

function failStatistics() {
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/statistics`, () =>
      HttpResponse.json(null, { status: 500 }),
    ),
  );
}

function serveStream() {
  const clients: WebSocketHandlerConnection["client"][] = [];

  worker.use(
    stream.addEventListener("connection", ({ client }) => {
      clients.push(client);
    }),
  );

  return {
    sendQuote(quote: Quote) {
      const message: StreamMessage = { type: "quotes", time: quote.time, quotes: [quote] };

      for (const client of clients) {
        client.send(JSON.stringify(message));
      }
    },
  };
}

function LiveApple() {
  useLivePrices();

  return <LiveKeyStatistics symbol="AAPL" />;
}

function renderApple() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LiveApple />
    </QueryClientProvider>,
  );
}

test("shows the session's open, previous close, day's range, 52-week range and volume", async () => {
  serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");
  expect(
    screen
      .getByRole("term")
      .elements()
      .map((term) => term.textContent),
  ).toEqual(["Open", "Previous close", "Day’s range", "52-week range", "Volume"]);
  expect(
    screen
      .getByRole("definition")
      .elements()
      .map((value) => value.textContent),
  ).toEqual(["$331.72", "$328.73", "$326.33 – $338.80", "$243.42 – $360.83", "30.81M"]);
});

test("while the market is open, the day's range and volume follow the live price, and a new high widens the 52-week range too", async () => {
  const live = serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  serveStatistics();

  const screen = await renderApple();
  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");

  live.sendQuote(appleQuote(FRIDAY_AFTERNOON + 60_000, { high: "361.00", volume: 31_000_000 }));

  await expect.element(screen.getByRole("definition").nth(4)).toHaveTextContent("31M");
  expect(screen.getByRole("definition").nth(2).element()).toHaveTextContent("$326.33 – $361.00");
  expect(screen.getByRole("definition").nth(3).element()).toHaveTextContent("$243.42 – $361.00");
  expect(screen.getByText(/As of/).query()).toBeNull();
});

test("before the next open, the numbers are the last session's, as of that day's close", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 18, 12, 30));
  serveStream();
  serveApple(appleQuote(Date.UTC(2026, 11, 18, 12, 29), { date: "2026-12-17", close: "337.76" }));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByText("As of Thursday’s close")).toBeVisible();
});

test("after today's close, the numbers are today's, as of today's close", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 18, 23, 30));
  serveStream();
  serveApple(appleQuote(Date.UTC(2026, 11, 18, 23, 29), { close: "337.76" }));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByText("As of today’s close")).toBeVisible();
});

test("in the evening, New York's date decides that the close was today, though it's already tomorrow in UTC", async () => {
  vi.setSystemTime(Date.UTC(2026, 11, 19, 2));
  serveStream();
  serveApple(appleQuote(Date.UTC(2026, 11, 19, 1, 59), { close: "337.76" }));
  serveStatistics();

  const screen = await renderApple();

  await expect.element(screen.getByText("As of today’s close")).toBeVisible();
});

test("if the stock list fails, key statistics show the failure, and Try again loads it again", async () => {
  serveStream();
  serveStatistics();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(null, { status: 500 }), {
      once: true,
    }),
  );

  const screen = await renderApple();

  await expect
    .element(screen.getByRole("status"))
    .toHaveTextContent("Couldn’t load key statistics");
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.element(screen.getByRole("definition").first()).toHaveTextContent("$331.72");
});

test("while loading, the labels show and nothing is announced", async () => {
  serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  const testFinished = Promise.withResolvers<void>();
  onTestFinished(() => testFinished.resolve());
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/statistics`, async () => {
      await testFinished.promise;

      return HttpResponse.json(null, { status: 500 });
    }),
  );

  const screen = await renderApple();

  await expect.element(screen.getByRole("term").first()).toHaveTextContent("Open");
  expect(
    screen
      .getByRole("definition")
      .elements()
      .map((value) => value.textContent),
  ).toEqual(["", "", "", "", ""]);

  await new Promise((resolve) => setTimeout(resolve, ANNOUNCEMENT_SETTLED_MS));

  expect(screen.getByRole("status").element()).toBeEmptyDOMElement();
});

test("a failure is announced, and Try again moves focus to the heading, so focus isn't lost when the button goes", async () => {
  serveStream();
  serveApple(appleQuote(FRIDAY_AFTERNOON));
  failStatistics();

  const screen = await renderApple();

  await expect
    .element(screen.getByRole("status"))
    .toHaveTextContent("Couldn’t load key statistics");
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.element(screen.getByRole("heading", { name: "Key statistics" })).toHaveFocus();
});
