import { API_PREFIX, STOCKS_PATH, type Stock } from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { LiveStockList } from "./live-stock-list.tsx";
import type { ListView } from "./stock-list.tsx";
import type { RowLinkProps } from "./stock-row.tsx";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

afterEach(() => {
  worker.resetHandlers();
  localStorage.clear();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await worker.stop();
});

function listed(symbol: string, name: string): Stock {
  return {
    symbol,
    name,
    quote: {
      symbol,
      price: "100.00",
      time: LISTED_AT,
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
    },
    trend: { start: 0, step: 900_000, end: 0, prices: [] },
  };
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

function RowLink({ symbol, ...props }: RowLinkProps) {
  return <a {...props} href={`#${symbol}`} />;
}

function ListWithView() {
  const [view, setView] = useState<ListView>("all");
  const [query, setQuery] = useState("");

  return (
    <LiveStockList
      view={view}
      onViewChange={setView}
      query={query}
      onQueryChange={setQuery}
      rowLink={RowLink}
    />
  );
}

test("search matches any part of a name, but only the start of a symbol", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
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

test("the status element is on the page and empty before its first message, so screen readers announce it", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
  const status = screen.getByRole("status");
  const first = status.element();

  expect(first).toBeEmptyDOMElement();
  await expect.element(status).toHaveTextContent("2 stocks");
  expect(status.element()).toBe(first);
});

test("Try again stays focused and pending while the list reloads, then focus moves to the heading", async () => {
  worker.use(failingStocks);

  const screen = await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
  const tryAgain = screen.getByRole("button", { name: "Try again" });
  const { promise: answered, resolve: answer } = Promise.withResolvers<void>();

  await expect.element(tryAgain).toBeVisible();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, async () => {
      await answered;

      return HttpResponse.json({ time: LISTED_AT, stocks: [listed("AAPL", "Apple")] });
    }),
  );
  await tryAgain.click();

  await expect.element(tryAgain).toHaveAttribute("aria-disabled", "true");
  await expect.element(tryAgain).toHaveFocus();

  answer();

  await expect.element(screen.getByRole("heading", { name: "Stocks" })).toHaveFocus();
});

async function renderListWithWatchlist(symbols: string[]) {
  worker.use(stocks);
  localStorage.setItem("watchlist", JSON.stringify(symbols));

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
}

test("each row's star shows whether its stock is in the watchlist", async () => {
  const screen = await renderListWithWatchlist(["AAPL"]);

  await expect
    .element(screen.getByRole("button", { name: "Watch Apple" }))
    .toHaveAttribute("aria-pressed", "true");
  await expect
    .element(screen.getByRole("button", { name: "Watch Microsoft" }))
    .toHaveAttribute("aria-pressed", "false");
});

test("undo brings back a removed star", async () => {
  const screen = await renderListWithWatchlist(["AAPL"]);
  const appleStar = screen.getByRole("button", { name: "Watch Apple" });

  await appleStar.click();

  await expect.element(appleStar).toHaveAttribute("aria-pressed", "false");
  await expect
    .element(screen.getByRole("dialog", { name: "Removed from watchlist" }))
    .toHaveAccessibleDescription("Apple");

  await screen.getByRole("button", { name: "Undo" }).click();

  await expect.element(appleStar).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => localStorage.getItem("watchlist")).toBe(JSON.stringify(["AAPL"]));
});

test("a failed save puts the star back and says so, and Try again saves it", async () => {
  const screen = await renderListWithWatchlist([]);
  const appleStar = screen.getByRole("button", { name: "Watch Apple" });
  await expect.element(appleStar).toBeVisible();
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("The storage is full", "QuotaExceededError");
  });

  await appleStar.click();

  await expect
    .element(screen.getByRole("dialog", { name: "Couldn’t save your watchlist" }))
    .toHaveAccessibleDescription("Apple");
  await expect.element(appleStar).toHaveAttribute("aria-pressed", "false");

  setItem.mockRestore();
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.element(appleStar).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => localStorage.getItem("watchlist")).toBe(JSON.stringify(["AAPL"]));
});

test("an Undo that fails to save says so, since its toast closes as it runs", async () => {
  const screen = await renderListWithWatchlist(["AAPL"]);
  const appleStar = screen.getByRole("button", { name: "Watch Apple" });
  await appleStar.click();
  await expect.element(appleStar).toHaveAttribute("aria-pressed", "false");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("The storage is full", "QuotaExceededError");
  });

  await screen.getByRole("button", { name: "Undo" }).click();

  await expect
    .element(screen.getByRole("dialog", { name: "Couldn’t save your watchlist" }))
    .toHaveAccessibleDescription("Apple");
  await expect.element(appleStar).toHaveAttribute("aria-pressed", "false");
});

test("the Watchlist view shows only starred stocks, and its count", async () => {
  const screen = await renderListWithWatchlist(["AAPL"]);

  await screen.getByRole("radio", { name: "Watchlist 1" }).click();

  await expect.element(screen.getByText("Apple")).toBeVisible();
  await expect.element(screen.getByText("Microsoft")).not.toBeInTheDocument();
  await expect.element(screen.getByRole("status")).toHaveTextContent("1 stock");
});

test("unstarring on the Watchlist view removes the row at once and moves focus to the next row's star", async () => {
  const screen = await renderListWithWatchlist(["AAPL", "MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 2" }).click();

  await screen.getByRole("button", { name: "Watch Apple" }).click();

  await expect.element(screen.getByText("Apple", { exact: true })).not.toBeInTheDocument();
  await expect.element(screen.getByRole("button", { name: "Watch Microsoft" })).toHaveFocus();
  await expect.element(screen.getByRole("radio", { name: "Watchlist 1" })).toBeVisible();
});
