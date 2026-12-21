import {
  type DayStatistics,
  type StreamMessage,
  stockReplySchema,
  type Trade,
  stockListSchema,
  streamMessageSchema,
  symbolsParam,
} from "@sarwa-take-home/contracts";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { buildServer } from "../server.ts";
import { setImmediate } from "node:timers/promises";

const THURSDAY_AFTERNOON = Date.UTC(2026, 11, 17, 19, 5);

const SATURDAY = Date.UTC(2026, 11, 19, 17);

const BACK_TO_LAST_SATURDAY = -(5 * 24 * 60 * 60 + 2 * 60 * 60 + 5 * 60) * 1000;

const textDecoder = new TextDecoder();

const ALL_SYMBOLS = ["AAPL", "MA", "V", "COST", "NVDA", "BRK.B", "SPY", "ANT"];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"], now: THURSDAY_AFTERNOON });
});

afterEach(() => {
  vi.useRealTimers();
});

async function settle() {
  for (let round = 0; round < 20; round += 1) {
    await setImmediate();
  }
}

async function startServer() {
  const server = buildServer({});
  onTestFinished(() => server.close());
  await server.ready();

  return server;
}

async function openStream(server: Awaited<ReturnType<typeof startServer>>, query = "") {
  const messages: StreamMessage[] = [];
  const closeCodes: number[] = [];
  const socket = await server.injectWS(
    `/api/stream${query}`,
    {},
    {
      onInit(client) {
        client.on("message", (data) => {
          messages.push(streamMessageSchema.parse(JSON.parse(textDecoder.decode(data as Buffer))));
        });
        client.on("close", (code) => {
          closeCodes.push(code);
        });
      },
    },
  );
  onTestFinished(() => socket.terminate());

  function send(message: unknown) {
    socket.send(typeof message === "string" ? message : JSON.stringify(message));
  }

  await settle();

  return { messages, send, closeCodes };
}

function tradesIn(messages: StreamMessage[]) {
  return messages.flatMap((message) => (message.type === "trades" ? message.trades : []));
}

function dayStatisticsIn(messages: StreamMessage[]): DayStatistics[] {
  return messages.flatMap((message) =>
    message.type === "day-statistics" ? message.statistics : [],
  );
}

async function listedRegularSession(
  server: Awaited<ReturnType<typeof startServer>>,
  symbol: string,
) {
  const response = await server.inject({ url: `/api/stocks/${symbol}` });

  return stockReplySchema.parse(response.json()).stock.quote.regularSession;
}

async function listedPrices(server: Awaited<ReturnType<typeof startServer>>) {
  const response = await server.inject({ url: `/api/stocks?symbols=${symbolsParam(ALL_SYMBOLS)}` });
  const stocks = stockListSchema.parse(response.json()).stocks;

  return new Map(stocks.map((stock) => [stock.symbol, stock.quote.price]));
}

test("sends the market status as soon as a browser connects", async () => {
  const server = await startServer();
  const { messages } = await openStream(server);

  expect(messages).toEqual([
    {
      type: "market",
      market: {
        state: "regular",
        time: THURSDAY_AFTERNOON,
        changesAt: Date.UTC(2026, 11, 17, 21),
        isEarlyClose: false,
        holiday: null,
      },
    },
  ]);
});

test("keeps every subscribed price current, sending only the stocks whose price changed", async () => {
  const server = await startServer();
  const { messages, send } = await openStream(server);
  send({ type: "subscribe", channel: "trades", symbols: ALL_SYMBOLS });
  await settle();
  const shown = new Map(tradesIn(messages).map((quote) => [quote.symbol, quote.price]));

  for (let second = 0; second < 10; second += 1) {
    messages.length = 0;
    await vi.advanceTimersByTimeAsync(1000);
    await settle();
    const changed: Trade[] = tradesIn(messages);

    for (const quote of changed) {
      expect(quote.price).not.toBe(shown.get(quote.symbol));
      shown.set(quote.symbol, quote.price);
    }

    const listed = await listedPrices(server);

    for (const symbol of ALL_SYMBOLS) {
      expect(shown.get(symbol)).toBe(listed.get(symbol));
    }
  }
});

test("a price message carries only each stock's symbol, price, time and session", async () => {
  const server = await startServer();
  const { messages, send } = await openStream(server);

  send({ type: "subscribe", channel: "trades", symbols: ["AAPL"] });
  await settle();

  expect(Object.keys(tradesIn(messages)[0] ?? {})).toEqual(["symbol", "price", "time", "session"]);
  expect(dayStatisticsIn(messages)).toEqual([]);
});

test("day statistics come only for the stocks subscribed to them, at once and then whenever they change", async () => {
  const server = await startServer();
  const { messages, send } = await openStream(server);

  send({ type: "subscribe", channel: "trades", symbols: ["AAPL", "MA"] });
  send({ type: "subscribe", channel: "day-statistics", symbols: ["AAPL"] });
  await settle();

  expect(dayStatisticsIn(messages)).toEqual([
    { symbol: "AAPL", regularSession: await listedRegularSession(server, "AAPL") },
  ]);

  for (let second = 0; second < 90; second += 1) {
    await vi.advanceTimersByTimeAsync(1000);
    await settle();
  }

  const sent = dayStatisticsIn(messages);
  expect(sent.length).toBeGreaterThan(1);
  expect(sent.every((statistics) => statistics.symbol === "AAPL")).toBe(true);
  expect(new Set(sent.map((statistics) => JSON.stringify(statistics))).size).toBe(sent.length);
  expect(sent.at(-1)?.regularSession).toEqual(await listedRegularSession(server, "AAPL"));
});

test("unsubscribing from day statistics stops them, and the prices keep coming", async () => {
  const server = await startServer();
  const { messages, send } = await openStream(server);
  send({ type: "subscribe", channel: "trades", symbols: ["AAPL"] });
  send({ type: "subscribe", channel: "day-statistics", symbols: ["AAPL"] });
  await settle();

  send({ type: "unsubscribe", channel: "day-statistics", symbols: ["AAPL"] });
  await settle();
  messages.length = 0;

  for (let second = 0; second < 90; second += 1) {
    await vi.advanceTimersByTimeAsync(1000);
    await settle();
  }

  expect(dayStatisticsIn(messages)).toEqual([]);
  expect(tradesIn(messages).length).toBeGreaterThan(0);
});

test("sends no prices while the market is closed", async () => {
  vi.setSystemTime(SATURDAY);
  const server = await startServer();
  const { messages, send } = await openStream(server);
  send({ type: "subscribe", channel: "trades", symbols: ALL_SYMBOLS });
  await settle();
  messages.length = 0;

  await vi.advanceTimersByTimeAsync(5000);
  await settle();

  expect(tradesIn(messages)).toEqual([]);
});

test("sends a heartbeat in each second with nothing else to send, so a quiet socket can't pass for a lost one", async () => {
  vi.setSystemTime(SATURDAY);
  const server = await startServer();
  const { messages, send } = await openStream(server);
  send({ type: "subscribe", channel: "trades", symbols: ALL_SYMBOLS });
  await settle();
  messages.length = 0;

  await vi.advanceTimersByTimeAsync(3000);
  await settle();

  expect(messages).toEqual([
    { type: "heartbeat", time: SATURDAY + 1000 },
    { type: "heartbeat", time: SATURDAY + 2000 },
    { type: "heartbeat", time: SATURDAY + 3000 },
  ]);
});

test("a demo clock in one browser doesn't change another's", async () => {
  const server = await startServer();
  const live = await openStream(server);
  const demo = await openStream(server, `?clockOffset=${BACK_TO_LAST_SATURDAY}`);
  live.send({ type: "subscribe", channel: "trades", symbols: ["AAPL"] });
  demo.send({ type: "subscribe", channel: "trades", symbols: ["AAPL"] });
  await settle();

  await vi.advanceTimersByTimeAsync(5000);
  await settle();

  expect(live.messages[0]).toMatchObject({ type: "market", market: { state: "regular" } });
  expect(demo.messages[0]).toMatchObject({ type: "market", market: { state: "closed" } });
  expect(tradesIn(live.messages).length).toBeGreaterThan(1);
  expect(tradesIn(demo.messages)).toHaveLength(1);
});

test("answers a malformed message with an error and keeps the socket open", async () => {
  const server = await startServer();
  const { messages, send } = await openStream(server);
  messages.length = 0;

  send("not json");
  send({ type: "subscribe", channel: "trades", symbols: [] });
  send({ type: "subscribe", symbols: ["AAPL"] });
  send({ type: "subscribe", channel: "trades", symbols: ["AAPL"] });
  await settle();

  expect(messages.map((message) => message.type)).toEqual(["error", "error", "error", "trades"]);
});

test("refuses the socket while the demo drops the connection", async () => {
  const server = await startServer();

  await expect(openStream(server, "?dropConnection=true")).rejects.toThrow("503");
});

test("holds every socket message for 8 seconds on a slow network", async () => {
  const server = await startServer();
  const { messages } = await openStream(server, "?slowNetwork=true");

  await vi.advanceTimersByTimeAsync(7999);
  await settle();
  expect(messages).toEqual([]);

  await vi.advanceTimersByTimeAsync(1);
  await settle();
  expect(messages).toMatchObject([{ type: "market" }]);
});

test("closes a socket that sends a message over 16 KB, while a subscription to every stock still fits", async () => {
  const server = await startServer();
  const flooder = await openStream(server);
  const viewer = await openStream(server);
  const everyStock = Array.from({ length: 600 }, () => "ABCDE.F");

  viewer.send({ type: "subscribe", channel: "trades", symbols: everyStock });
  flooder.send("x".repeat(16 * 1024 + 1));
  await settle();

  expect(flooder.closeCodes).toEqual([1009]);
  expect(viewer.closeCodes).toEqual([]);
  expect(viewer.messages.at(-1)).toMatchObject({ type: "error" });
});
