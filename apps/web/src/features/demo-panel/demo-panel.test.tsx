import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  MARKET_STATUS_PATH,
  type MarketStatus,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useDemoSettings } from "@/market/demo/demo-settings.ts";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { DemoPanel } from "./demo-panel.tsx";

const NOW = Date.UTC(2026, 11, 18, 22, 5);

const CLOSED: MarketStatus = {
  state: "closed",
  time: NOW,
  changesAt: NOW + 60 * 60 * 1000,
  isEarlyClose: false,
  holiday: null,
};

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

afterEach(() => {
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

function withQueries(children: ReactNode) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

test("a demo clock that fails to load puts the choice back, so the panel never shows hours the page isn't in", async () => {
  const errors: unknown[] = [];
  const keepError = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.error);
  };
  window.addEventListener("error", keepError);

  worker.use(
    http.get(`${API_PREFIX}${MARKET_STATUS_PATH}`, () => HttpResponse.json(CLOSED)),
    http.get(`${API_PREFIX}${DEMO_CLOCK_PATH}`, () => new HttpResponse(null, { status: 500 })),
  );

  await render(
    withQueries(
      <DemoPanel trigger={<button type="button">Demo</button>} side="top" align="center" />,
    ),
  );
  await page.getByRole("button", { name: "Demo" }).click();
  await page.getByRole("radio", { name: "Closed" }).click();

  await expect.poll(() => errors.length).toBe(1);
  await expect.element(page.getByRole("radio", { name: "Follow New York time" })).toBeChecked();
  expect(useDemoSettings.getState().hours).toBe("new-york");

  window.removeEventListener("error", keepError);
});
