import { marketStatusSchema } from "@sarwa-take-home/contracts";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { buildServer } from "../server.ts";

const THURSDAY_AFTERNOON = Date.UTC(2026, 11, 17, 19, 5);

const THURSDAY_CLOSE = Date.UTC(2026, 11, 17, 21, 0);

const REGULAR_UNTIL_THE_CLOSE = {
  state: "regular",
  time: THURSDAY_AFTERNOON,
  changesAt: THURSDAY_CLOSE,
  isEarlyClose: false,
  holiday: null,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: THURSDAY_AFTERNOON });
});

afterEach(() => {
  vi.useRealTimers();
});

function startServer() {
  const server = buildServer({});
  onTestFinished(() => server.close());

  return server;
}

test("ignores the demo clock, so the demo panel can say what New York is doing", async () => {
  const server = startServer();
  const backToTheWeekend = -5 * 24 * 60 * 60 * 1000;
  const response = await server.inject({
    url: `/api/market-status?clockOffset=${backToTheWeekend}`,
  });

  expect(marketStatusSchema.parse(response.json())).toEqual(REGULAR_UNTIL_THE_CLOSE);
});
