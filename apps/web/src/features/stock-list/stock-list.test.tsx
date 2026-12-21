import {
  API_PREFIX,
  type Quote,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StreamMessage,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useLivePrices } from "@/market/live-prices.ts";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { LiveStockList } from "./live-stock-list.tsx";
import type { ListView } from "./stock-list.tsx";
import type { RowLinkProps } from "./stock-row.tsx";

const LISTED_AT = Date.UTC(2026, 11, 18, 15, 0);

const stream = ws.link(`${API_PREFIX}${STREAM_PATH}`);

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

function quote(symbol: string, price: string, time: number, previousClose = "99.00"): Quote {
  return {
    symbol,
    price,
    time,
    session: "regular",
    regularSession: {
      date: "2026-12-18",
      open: "99.00",
      high: "103.00",
      low: "98.00",
      close: null,
      previousClose,
      volume: 1_000_000,
    },
  };
}

function listed(symbol: string, name: string): Stock {
  return { symbol, name, quote: quote(symbol, "100.00", LISTED_AT), trend: [] };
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

function LivePage() {
  useLivePrices();

  return (
    <ToastRegion label="Notifications">
      <ListWithView />
    </ToastRegion>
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

test("a row's price and change follow the price the server sends", async () => {
  await page.viewport(1024, 768);
  worker.use(
    stocks,
    stream.addEventListener("connection", ({ client }) => {
      client.addEventListener("message", () => {
        const update = quote("AAPL", "101.00", LISTED_AT + 1, "98.00");
        const message: StreamMessage = { type: "quotes", time: update.time, quotes: [update] };

        client.send(JSON.stringify(message));
      });
    }),
  );

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <LivePage />
    </QueryClientProvider>,
  );
  const apple = screen.getByRole("listitem").filter({ hasText: "Apple" });

  await expect.element(apple.getByText("$101.00")).toBeVisible();
  await expect.element(apple.getByText("+$3.00 (+3.06%)")).toBeVisible();
});

test("under 26rem wide, a row shows its change as a percent only", async () => {
  await page.viewport(375, 812);
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
  const apple = screen.getByRole("listitem").filter({ hasText: "Apple" });

  await expect.element(apple.getByText("+1.01%")).toBeVisible();
  await expect.element(apple.getByText("+$1.00 (+1.01%)")).not.toBeVisible();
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

test("screen readers hear how many stocks show once the list loads", async () => {
  worker.use(stocks);

  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );

  await expect.element(screen.getByRole("status")).toHaveTextContent("2 stocks");
});

test("a second failure in a row changes the status text, so VoiceOver reads it again", async () => {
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
  const status = screen.getByRole("status");

  await expect.element(status).toHaveTextContent("Couldn’t load stocks");
  await screen.getByRole("button", { name: "Try again" }).click();

  await expect.poll(() => status.element().textContent).toBe("Couldn’t load stocks\u00A0");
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

test("while Try again is pending, screen readers hear Loading stocks", async () => {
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

  await expect.element(tryAgain).toBeVisible();
  const { promise: answered, resolve: answer } = Promise.withResolvers<void>();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, async () => {
      await answered;

      return HttpResponse.json(null, { status: 500 });
    }),
  );
  await tryAgain.click();

  await expect.element(screen.getByRole("status")).toHaveTextContent("Loading stocks…");

  answer();
});

test("coming back to a list that failed shows the loading rows, not a pending Try again the user didn't press", async () => {
  worker.use(failingStocks);

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const list = (
    <QueryClientProvider client={queryClient}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>
  );
  const first = await render(list);

  await expect.element(first.getByRole("button", { name: "Try again" })).toBeVisible();
  await first.unmount();
  const { promise: answered, resolve: answer } = Promise.withResolvers<void>();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, async () => {
      await answered;

      return HttpResponse.json(null, { status: 500 });
    }),
  );
  const second = await render(list);

  await expect.element(second.getByRole("status")).toHaveTextContent("Loading stocks…");
  await expect.element(second.getByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  answer();
});

test("focus moves from Try again to the heading when a reload the user didn't start brings the list back", async () => {
  worker.use(failingStocks);

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
  const tryAgain = screen.getByRole("button", { name: "Try again" });

  await expect.element(tryAgain).toBeVisible();
  tryAgain.element().focus();
  worker.use(stocks);
  await queryClient.refetchQueries();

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

test("the Watchlist view shows only starred stocks, and its count", async () => {
  const screen = await renderListWithWatchlist(["AAPL"]);

  await screen.getByRole("radio", { name: "Watchlist 1" }).click();

  await expect.element(screen.getByText("Apple")).toBeVisible();
  await expect.element(screen.getByText("Microsoft")).not.toBeInTheDocument();
  await expect.element(screen.getByRole("status")).toHaveTextContent("1 stock");
});

test("an empty watchlist says No stocks yet, with no search", async () => {
  const screen = await renderListWithWatchlist([]);
  await expect.element(screen.getByText("Apple")).toBeVisible();

  await screen.getByRole("radio", { name: "Watchlist 0" }).click();

  await expect.element(screen.getByText("No stocks yet")).toBeVisible();
  await expect.element(screen.getByText("Star a stock to keep it here.")).toBeVisible();
  await expect.element(screen.getByRole("searchbox")).not.toBeInTheDocument();
});

test("unstarring on the Watchlist view removes the row at once and moves focus to the next row's star", async () => {
  const screen = await renderListWithWatchlist(["AAPL", "MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 2" }).click();

  await screen.getByRole("button", { name: "Watch Apple" }).click();

  await expect.element(screen.getByText("Apple", { exact: true })).not.toBeInTheDocument();
  await expect.element(screen.getByRole("button", { name: "Watch Microsoft" })).toHaveFocus();
  await expect.element(screen.getByRole("radio", { name: "Watchlist 1" })).toBeVisible();
});

test("unstarring the last row on the Watchlist view moves focus to the heading", async () => {
  const screen = await renderListWithWatchlist(["MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 1" }).click();

  await screen.getByRole("button", { name: "Watch Microsoft" }).click();

  await expect.element(screen.getByText("No stocks yet")).toBeVisible();
  await expect.element(screen.getByRole("heading", { name: "Stocks" })).toHaveFocus();
});

test("unstarring the bottom row on the Watchlist view moves focus to the star of the row above", async () => {
  const screen = await renderListWithWatchlist(["AAPL", "MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 2" }).click();

  await screen.getByRole("button", { name: "Watch Microsoft" }).click();

  await expect.element(screen.getByText("Microsoft", { exact: true })).not.toBeInTheDocument();
  await expect.element(screen.getByRole("button", { name: "Watch Apple" })).toHaveFocus();
});
