import { demoClockSchema, stockListSchema } from "@sarwa-take-home/contracts";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { buildServer } from "../server.ts";

const THURSDAY_AFTERNOON = Date.UTC(2026, 11, 17, 19, 5);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"], now: THURSDAY_AFTERNOON });
});

afterEach(() => {
  vi.useRealTimers();
});

function startServer() {
  const server = buildServer({});
  onTestFinished(() => server.close());

  return server;
}

test("puts the demo clock 30 minutes into the most recent pre-market", async () => {
  const server = startServer();
  const response = await server.inject({ url: "/api/demo-clock?state=pre-market" });
  const ninePastFourThirty = -(9 * 60 + 35) * 60 * 1000;

  expect(demoClockSchema.parse(response.json())).toEqual({ clockOffset: ninePastFourThirty });
});

test("puts the demo clock 30 minutes into the last closed spell, the weekend", async () => {
  const server = startServer();
  const response = await server.inject({ url: "/api/demo-clock?state=closed" });
  const backToFridayHalfPastEight = -(5 * 24 * 60 + 17 * 60 + 35) * 60 * 1000;

  expect(demoClockSchema.parse(response.json())).toEqual({
    clockOffset: backToFridayHalfPastEight,
  });
});

test("prices follow the demo clock", async () => {
  const server = startServer();
  const clock = await server.inject({ url: "/api/demo-clock?state=pre-market" });
  const { clockOffset } = demoClockSchema.parse(clock.json());
  const response = await server.inject({ url: `/api/stocks?clockOffset=${clockOffset}` });
  const stocks = stockListSchema.parse(response.json()).stocks;

  expect(stocks.find((stock) => stock.symbol === "NVDA")?.quote.session).toBe("pre-market");
});

test("refuses a clock offset in the future, so tomorrow's prices stay hidden", async () => {
  const server = startServer();
  const response = await server.inject({ url: "/api/stocks?clockOffset=1000" });

  expect(response.statusCode).toBe(400);
});

test("holds API replies for 2 seconds on a slow network", async () => {
  const server = startServer();
  let isAnswered = false;
  const reply = server.inject({ url: "/api/stocks?slowNetwork=true" }).then((response) => {
    isAnswered = true;

    return response;
  });

  await vi.advanceTimersByTimeAsync(1999);
  expect(isAnswered).toBe(false);

  await vi.advanceTimersByTimeAsync(1);
  expect((await reply).statusCode).toBe(200);
});

test("a dropped connection on a slow network is refused after 2 seconds, as every slow reply is", async () => {
  const server = startServer();
  let isAnswered = false;
  const reply = server
    .inject({
      url: "/api/stream?dropConnection=true&slowNetwork=true",
      headers: { connection: "Upgrade", upgrade: "websocket" },
    })
    .then((response) => {
      isAnswered = true;

      return response;
    });

  await vi.advanceTimersByTimeAsync(1999);
  expect(isAnswered).toBe(false);

  await vi.advanceTimersByTimeAsync(1);
  expect((await reply).statusCode).toBe(503);
});
