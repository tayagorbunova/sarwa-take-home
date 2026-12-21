import {
  API_PREFIX,
  STOCKS_PATH,
  STREAM_PATH,
  type Stock,
  type StreamRequest,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupWorker } from "msw/browser";
import { HttpResponse, http } from "msw/http";
import { ws } from "msw/ws";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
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
    total: 2,
    nextCursor: null,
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

function renderList() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );
}

const FIRST_PAGE = Array.from({ length: 50 }, (_, index) => listed(`S${index}`, `Stock ${index}`));

test("loads the next stocks as the end of the list comes near, and counts every stock from the start", async () => {
  const cursors: (string | null)[] = [];
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      cursors.push(cursor);

      return HttpResponse.json(
        cursor === null
          ? { time: LISTED_AT, stocks: FIRST_PAGE, total: 51, nextCursor: "50" }
          : { time: LISTED_AT, stocks: [listed("ZTS", "Zoetis")], total: 51, nextCursor: null },
      );
    }),
  );
  const screen = await renderList();

  await expect.element(screen.getByRole("status")).toHaveTextContent("51 stocks");
  expect(cursors).toEqual([null]);

  screen.getByText("Stock 49").element().scrollIntoView();

  await expect.element(screen.getByText("Zoetis")).toBeVisible();
  expect(cursors).toEqual([null, "50"]);
});

function ListWithPrices() {
  useLivePrices();

  return <ListWithView />;
}

test("the price socket follows the rows on screen: rows scrolled in are subscribed at once, rows scrolled away are unsubscribed together about a second later", async () => {
  const requests: { request: StreamRequest; at: number }[] = [];
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
      HttpResponse.json({ time: LISTED_AT, stocks: FIRST_PAGE, total: 50, nextCursor: null }),
    ),
    stream.addEventListener("connection", ({ client }) => {
      client.addEventListener("message", (event) => {
        requests.push({
          request: JSON.parse(event.data as string) as StreamRequest,
          at: performance.now(),
        });
      });
    }),
  );
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithPrices />
      </ToastRegion>
    </QueryClientProvider>,
  );

  await expect
    .poll(() => requests[0]?.request)
    .toMatchObject({ type: "subscribe", channel: "trades" });
  expect(requests[0]?.request.symbols).toContain("S0");
  expect(requests[0]?.request.symbols).not.toContain("S49");

  const scrolledAt = performance.now();
  document.querySelector("li:last-child")?.scrollIntoView();

  await expect
    .poll(() => requests.find((sent) => sent.request.symbols.includes("S49"))?.request.type)
    .toBe("subscribe");
  expect(requests.some((sent) => sent.request.type === "unsubscribe")).toBe(false);

  await expect
    .poll(() => requests.filter((sent) => sent.request.type === "unsubscribe"), { timeout: 3000 })
    .toHaveLength(1);
  const unsubscribed = requests.find((sent) => sent.request.type === "unsubscribe");
  expect(unsubscribed?.request.symbols).toEqual(expect.arrayContaining(["S0", "S1"]));
  expect((unsubscribed?.at ?? 0) - scrolledAt).toBeGreaterThan(900);
  expect(requests.every((sent) => sent.request.channel === "trades")).toBe(true);
});

test("if the next stocks fail to load, the loaded rows stay, and Try again at the end loads them and moves focus to the first new row", async () => {
  let nextPageAsks = 0;
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      if (new URL(request.url).searchParams.get("cursor") === null) {
        return HttpResponse.json({
          time: LISTED_AT,
          stocks: FIRST_PAGE,
          total: 51,
          nextCursor: "50",
        });
      }

      nextPageAsks += 1;

      return nextPageAsks === 1
        ? HttpResponse.json(null, { status: 500 })
        : HttpResponse.json({
            time: LISTED_AT,
            stocks: [listed("ZTS", "Zoetis")],
            total: 51,
            nextCursor: null,
          });
    }),
  );
  const screen = await renderList();
  await expect.element(screen.getByText("Stock 0", { exact: true })).toBeVisible();

  screen.getByText("Stock 49").element().scrollIntoView();

  await expect.element(screen.getByText("Couldn’t load more stocks")).toBeVisible();
  await expect.element(screen.getByText("Stock 0", { exact: true })).toBeInTheDocument();
  await screen.getByRole("button", { name: "Try again" }).click();
  await expect.element(screen.getByText("Zoetis")).toBeVisible();
  await expect.element(screen.getByRole("link", { name: /Zoetis/ })).toHaveFocus();
});

test("search asks the server once typing pauses, not at every key", async () => {
  const queries: string[] = [];
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const query = new URL(request.url).searchParams.get("query") ?? "";
      queries.push(query);
      const stocks = query === "zoe" ? [listed("ZTS", "Zoetis")] : [listed("AAPL", "Apple")];

      return HttpResponse.json({ time: LISTED_AT, stocks, total: 1, nextCursor: null });
    }),
  );
  const screen = await renderList();
  await expect.element(screen.getByText("Apple")).toBeVisible();

  await userEvent.type(screen.getByRole("searchbox", { name: "Search stocks" }), "zoe");

  await expect.element(screen.getByText("Zoetis")).toBeVisible();
  await expect.element(screen.getByText("Apple")).not.toBeInTheDocument();
  expect(queries).toEqual(["", "zoe"]);
});

test("clearing a search that found nothing keeps the search box and its focus while the list comes back", async () => {
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const query = new URL(request.url).searchParams.get("query") ?? "";
      const stocks = query === "" ? [listed("AAPL", "Apple")] : [];

      return HttpResponse.json({ time: LISTED_AT, stocks, total: stocks.length, nextCursor: null });
    }),
  );
  const screen = await renderList();
  const search = screen.getByRole("searchbox", { name: "Search stocks" });
  await search.fill("zzz");
  await expect.element(screen.getByText(/^No stocks match “.zzz.”$/)).toBeVisible();

  await search.fill("");

  await expect.element(search).toHaveFocus();
  await expect.element(screen.getByText("Apple")).toBeVisible();
  await expect.element(search).toHaveFocus();
});

test("a search the server finds nothing for says so", async () => {
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const query = new URL(request.url).searchParams.get("query") ?? "";
      const stocks = query === "" ? [listed("AAPL", "Apple")] : [];

      return HttpResponse.json({ time: LISTED_AT, stocks, total: stocks.length, nextCursor: null });
    }),
  );
  const screen = await renderList();
  await expect.element(screen.getByText("Apple")).toBeVisible();

  await screen.getByRole("searchbox", { name: "Search stocks" }).fill("zzz");

  await expect.element(screen.getByText(/^No stocks match “.zzz.”$/)).toBeVisible();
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

      return HttpResponse.json({
        time: LISTED_AT,
        stocks: [listed("AAPL", "Apple")],
        total: 1,
        nextCursor: null,
      });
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

test("on the Watchlist view, search matches any part of a name, but only the start of a symbol, without asking the server", async () => {
  const screen = await renderListWithWatchlist(["AAPL", "MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 2" }).click();
  await expect.element(screen.getByText("Microsoft")).toBeVisible();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(null, { status: 500 })),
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

test("the Watchlist view shows a starred stock that isn't on the list's first page, asked for by its symbol", async () => {
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, ({ request }) => {
      const symbols = new URL(request.url).searchParams.get("symbols");

      return HttpResponse.json({
        time: LISTED_AT,
        stocks: symbols === "ZTS" ? [listed("ZTS", "Zoetis")] : [listed("AAPL", "Apple")],
        total: 1,
        nextCursor: null,
      });
    }),
  );
  localStorage.setItem("watchlist", JSON.stringify(["ZTS"]));
  const screen = await render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastRegion label="Notifications">
        <ListWithView />
      </ToastRegion>
    </QueryClientProvider>,
  );

  await screen.getByRole("radio", { name: "Watchlist 1" }).click();

  await expect.element(screen.getByText("Zoetis")).toBeVisible();
  await expect.element(screen.getByText("Apple")).not.toBeInTheDocument();
});

test("unstarring on the Watchlist view removes the row at once and moves focus to the next row's star", async () => {
  const screen = await renderListWithWatchlist(["AAPL", "MSFT"]);
  await screen.getByRole("radio", { name: "Watchlist 2" }).click();

  await screen.getByRole("button", { name: "Watch Apple" }).click();

  await expect.element(screen.getByText("Apple", { exact: true })).not.toBeInTheDocument();
  await expect.element(screen.getByRole("button", { name: "Watch Microsoft" })).toHaveFocus();
  await expect.element(screen.getByRole("radio", { name: "Watchlist 1" })).toBeVisible();
});
