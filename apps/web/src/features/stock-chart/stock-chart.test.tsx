import {
  API_PREFIX,
  type CandleHistory,
  type Period,
  type PriceHistory,
  type Quote,
  STOCKS_PATH,
  type StockList,
  type TradingDay,
} from "@sarwa-take-home/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HttpResponse, http } from "msw/http";
import { setupWorker } from "msw/browser";
import { useState } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import "@/ui/theme/global.css";
import { failUnansweredApiCalls } from "@/testing/fail-unanswered-api-calls.ts";
import { type ChartKind, LiveStockChart, StockChart } from "./index.ts";

const HOUR = 60 * 60_000;

const DAY_START = Date.UTC(2026, 11, 18, 1, 0);

const FRIDAY_5_55_PM = Date.UTC(2026, 11, 18, 22, 55);

const worker = setupWorker();

beforeAll(async () => {
  await worker.start({ quiet: true, onUnhandledFrame: failUnansweredApiCalls });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FRIDAY_5_55_PM + 60_000);
});

afterEach(() => {
  vi.useRealTimers();
  worker.resetHandlers();
});

afterAll(async () => {
  await worker.stop();
});

const AFTER_HOURS_QUOTE: Quote = {
  symbol: "AAPL",
  price: "338.36",
  time: FRIDAY_5_55_PM,
  session: "after-hours",
  regularSession: {
    date: "2026-12-18",
    open: "331.72",
    high: "338.80",
    low: "326.33",
    close: "337.76",
    previousClose: "328.73",
    volume: 30_810_000,
  },
};

const APPLE_LIST: StockList = {
  time: FRIDAY_5_55_PM,
  stocks: [{ symbol: "AAPL", name: "Apple", quote: AFTER_HOURS_QUOTE, trend: [] }],
};

function decemberDay(date: number): TradingDay {
  return {
    date: `2026-12-${date}`,
    start: Date.UTC(2026, 11, date, 1),
    regularClose: Date.UTC(2026, 11, date, 21),
    end: Date.UTC(2026, 11, date + 1, 1),
  };
}

const FRIDAY = decemberDay(18);

const APPLE_DAY: PriceHistory = {
  symbol: "AAPL",
  period: "1D",
  day: FRIDAY,
  points: [
    { time: DAY_START, price: "329.00", session: "after-hours" },
    { time: Date.UTC(2026, 11, 18, 14, 30), price: "331.72", session: "regular" },
    { time: Date.UTC(2026, 11, 18, 21, 0), price: "337.76", session: "regular" },
    { time: FRIDAY_5_55_PM, price: "338.36", session: "after-hours" },
  ],
  nextPointAt: FRIDAY_5_55_PM + 5 * 60_000,
};

const APPLE_WEEK: PriceHistory = {
  symbol: "AAPL",
  period: "1W",
  days: [
    decemberDay(11),
    decemberDay(14),
    decemberDay(15),
    decemberDay(16),
    decemberDay(17),
    FRIDAY,
  ],
  points: [
    { time: Date.UTC(2026, 11, 12, 0), price: "339.00", session: "after-hours" },
    { time: Date.UTC(2026, 11, 12, 1), price: "339.10", session: "after-hours" },
    { time: Date.UTC(2026, 11, 14, 1), price: "339.10", session: "after-hours" },
    { time: Date.UTC(2026, 11, 14, 17), price: "338.00", session: "regular" },
    { time: Date.UTC(2026, 11, 15, 17), price: "336.00", session: "regular" },
    { time: Date.UTC(2026, 11, 16, 17), price: "335.00", session: "regular" },
    { time: Date.UTC(2026, 11, 17, 17), price: "334.00", session: "regular" },
    { time: FRIDAY_5_55_PM, price: "338.36", session: "after-hours" },
  ],
  nextPointAt: FRIDAY_5_55_PM + 5 * 60_000,
};

const APPLE_YEAR: PriceHistory = {
  symbol: "AAPL",
  period: "1Y",
  points: [
    { time: Date.UTC(2025, 11, 18, 21, 0), price: "250.00", session: "regular" },
    { time: Date.UTC(2026, 5, 18, 20, 0), price: "301.10", session: "regular" },
    { time: FRIDAY_5_55_PM, price: "338.36", session: "after-hours" },
  ],
  nextPointAt: null,
};

const APPLE_DAY_CANDLES: CandleHistory = {
  symbol: "AAPL",
  period: "1D",
  day: FRIDAY,
  length: "PT30M",
  candles: [
    { time: DAY_START, open: "329.00", high: "329.40", low: "328.90", close: "329.10" },
    {
      time: DAY_START + 19.5 * HOUR,
      open: "336.10",
      high: "338.80",
      low: "335.95",
      close: "337.76",
    },
    {
      time: DAY_START + 20 * HOUR,
      open: "337.76",
      high: "338.50",
      low: "337.70",
      close: "338.36",
    },
  ],
  lastCandleEndsAt: DAY_START + 20.5 * HOUR,
  time: FRIDAY_5_55_PM,
};

const HISTORIES: Partial<Record<Period, PriceHistory>> = {
  "1D": APPLE_DAY,
  "1W": APPLE_WEEK,
  "1Y": APPLE_YEAR,
};

function serveApple() {
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () => HttpResponse.json(APPLE_LIST)),
    http.get(`${API_PREFIX}/stocks/AAPL/history`, ({ request }) => {
      const period = new URL(request.url).searchParams.get("period") as Period;

      return HttpResponse.json(HISTORIES[period] ?? null);
    }),
    http.get(`${API_PREFIX}/stocks/AAPL/candles`, () => HttpResponse.json(APPLE_DAY_CANDLES)),
  );
}

function AppleChart() {
  const [period, setPeriod] = useState<Period>("1D");
  const [kind, setKind] = useState<ChartKind>("line");

  return (
    <LiveStockChart
      symbol="AAPL"
      period={period}
      onPeriodChange={setPeriod}
      kind={kind}
      onKindChange={setKind}
    />
  );
}

function axisLabels() {
  return [...document.querySelectorAll("svg text")].map((label) => label.textContent);
}

function renderChart() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AppleChart />
    </QueryClientProvider>,
  );
}

test("1D shows the day's chart, its summary and the price with today's changes", async () => {
  serveApple();
  await renderChart();

  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(chart).toHaveAccessibleDescription("From $328.73 to $338.36, up 2.93%");
  await expect.element(page.getByText("$338.36")).toBeVisible();
  await expect.element(page.getByText("+$9.03 (+2.75%) Today")).toBeVisible();
  await expect.element(page.getByText("+$0.60 (+0.18%) After hours")).toBeVisible();
});

test("choosing 1Y loads the year and shows the change over the whole year", async () => {
  serveApple();
  await renderChart();

  await page.getByRole("radio", { name: "1Y" }).click();

  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 year" }))
    .toBeVisible();
  await expect.element(page.getByText("+$88.36 (+35.34%) Past year")).toBeVisible();
  await expect.element(page.getByText(/After hours/)).not.toBeInTheDocument();
});

test("stepping through the 1D chart reads each point's time, price and change; the evening's first points, still at the day before's after-hours price, measure from the previous close", async () => {
  serveApple();
  await renderChart();
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });

  await expect.element(chart).toBeInTheDocument();
  chart.element().focus();
  await userEvent.keyboard("{ArrowLeft}");

  await expect
    .element(chart)
    .toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^4:00\sPM ET, \$337\.76, up 2\.75%$/),
    );
  await expect.element(page.getByText("$337.76")).toBeVisible();
  await expect.element(page.getByText("+$9.03 (+2.75%)", { exact: true })).toBeVisible();

  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");

  await expect
    .element(chart)
    .toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^After hours, 8:00\sPM ET, \$329\.00, up 0\.08%$/),
    );
  await expect.element(page.getByText("+$0.27 (+0.08%) After hours")).toBeVisible();
});

test("on 1D, an after-hours point's change runs from the 4 PM close, matching the after-hours line", async () => {
  serveApple();
  await renderChart();
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });

  await expect.element(chart).toBeInTheDocument();
  chart.element().focus();

  await expect
    .element(chart)
    .toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^After hours, 5:55\sPM ET, \$338\.36, up 0\.18%$/),
    );
  await expect.element(page.getByText("+$0.60 (+0.18%) After hours")).toBeVisible();
  await expect.element(page.getByText(/Today/)).not.toBeInTheDocument();
});

test("pointing at a candle reads its time, open, high, low and close; after 4 PM it measures from the close, like the after-hours line", async () => {
  serveApple();
  await renderChart();

  await page.getByRole("radio", { name: "Candles" }).click();
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(page.getByText("Loading the chart…")).not.toBeInTheDocument();
  chart.element().focus();

  await expect
    .element(chart)
    .toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(
        /^4:00\sPM ET, open \$337\.76, high \$338\.50, low \$337\.70, close \$338\.36, up 0\.18%$/,
      ),
    );
  await expect.element(page.getByText("+$0.60 (+0.18%)", { exact: true })).toBeVisible();

  await userEvent.keyboard("{ArrowLeft}");

  await expect
    .element(chart)
    .toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(
        /^3:30\sPM ET, open \$336\.10, high \$338\.80, low \$335\.95, close \$337\.76, up 2\.75%$/,
      ),
    );
  await expect.element(page.getByText("+$9.03 (+2.75%)", { exact: true })).toBeVisible();
});

test("before a stock's first trade of the day, the candle chart says No trades yet", async () => {
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/candles`, () =>
      HttpResponse.json({ ...APPLE_DAY_CANDLES, candles: [], lastCandleEndsAt: null }),
    ),
  );
  await renderChart();

  await page.getByRole("radio", { name: "Candles" }).click();

  await expect.element(page.getByText("No trades yet")).toBeVisible();
});

test("a history that fails to load says so, and Try again loads it", async () => {
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}/stocks/AAPL/history`, () => HttpResponse.json(null, { status: 500 }), {
      once: true,
    }),
  );
  await renderChart();

  await expect.element(page.getByText("Couldn’t load the chart")).toBeVisible();
  await expect.element(page.getByRole("status")).toHaveTextContent("Couldn’t load the chart");

  await page.getByRole("button", { name: "Try again" }).click();

  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(chart).toBeVisible();
  expect(document.activeElement?.contains(chart.element())).toBe(true);
});

test("the 1W chart marks each trading day, so Friday's 8 PM point stays on Friday and Monday starts on Sunday evening", async () => {
  serveApple();
  await renderChart();

  await page.getByRole("radio", { name: "1W" }).click();

  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 week" }))
    .toBeVisible();
  await expect.poll(axisLabels).toContain("Mon");
  expect(axisLabels()).not.toContain("Sat");
});

test("switching the period forgets the point being hovered, so the price shows the new period's change", async () => {
  serveApple();
  await renderChart();
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(chart).toBeInTheDocument();

  await userEvent.hover(page.elementLocator(chart.element().parentElement ?? chart.element()));
  await expect.element(page.getByText(/Today/)).not.toBeInTheDocument();
  page.getByRole("radio", { name: "1D" }).element().focus();
  await userEvent.keyboard("{ArrowRight}");

  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 week" }))
    .toBeVisible();
  await expect.element(page.getByText("-$0.64 (-0.19%) Past week")).toBeVisible();
});

test("from 8 PM until the first overnight trade, the 1D chart measures the new day from the close just made", async () => {
  const thursday7_58PM = Date.UTC(2026, 11, 18, 0, 58);
  vi.setSystemTime(DAY_START + 6 * 60_000);
  const quote: Quote = {
    symbol: "AAPL",
    price: "329.00",
    time: thursday7_58PM,
    session: "after-hours",
    regularSession: {
      date: "2026-12-17",
      open: "326.00",
      high: "329.10",
      low: "325.40",
      close: "328.73",
      previousClose: "325.00",
      volume: 28_400_000,
    },
  };
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
      HttpResponse.json({
        time: DAY_START + 5 * 60_000,
        stocks: [{ symbol: "AAPL", name: "Apple", quote, trend: [] }],
      } satisfies StockList),
    ),
    http.get(`${API_PREFIX}/stocks/AAPL/history`, () =>
      HttpResponse.json({
        symbol: "AAPL",
        period: "1D",
        day: FRIDAY,
        points: [
          { time: DAY_START, price: "329.00", session: "after-hours" },
          { time: DAY_START + 5 * 60_000, price: "329.00", session: "after-hours" },
        ],
        nextPointAt: DAY_START + 10 * 60_000,
      } satisfies PriceHistory),
    ),
  );
  await renderChart();

  await expect
    .element(page.getByRole("slider", { name: "Apple price chart, 1 day" }))
    .toHaveAccessibleDescription("From $328.73 to $329.00, up 0.08%");
});

function colourOf(token: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  document.body.append(probe);

  return getComputedStyle(probe).color;
}

test("the line is green when the period ended higher and red when it ended lower", async () => {
  serveApple();
  await renderChart();
  const day = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(day).toBeInTheDocument();

  expect(getComputedStyle(day.element().parentElement ?? day.element()).color).toBe(
    colourOf("--color-chart-gain"),
  );

  await page.getByRole("radio", { name: "1W" }).click();
  const week = page.getByRole("slider", { name: "Apple price chart, 1 week" });
  await expect.element(week).toBeInTheDocument();

  expect(getComputedStyle(week.element().parentElement ?? week.element()).color).toBe(
    colourOf("--color-chart-loss"),
  );
});

test("a 1D chart of a trading day before the live price's keeps loading, instead of measuring from the wrong close", async () => {
  const mondayQuote: Quote = {
    ...AFTER_HOURS_QUOTE,
    regularSession: { ...AFTER_HOURS_QUOTE.regularSession, date: "2026-12-21" },
  };
  serveApple();
  worker.use(
    http.get(`${API_PREFIX}${STOCKS_PATH}`, () =>
      HttpResponse.json({
        ...APPLE_LIST,
        stocks: [{ symbol: "AAPL", name: "Apple", quote: mondayQuote, trend: [] }],
      } satisfies StockList),
    ),
  );
  await renderChart();

  await expect.element(page.getByText("$338.36")).toBeVisible();
  await expect.element(page.getByText("Loading the chart…")).toBeInTheDocument();
  await expect.element(page.getByRole("slider")).not.toBeInTheDocument();
});

test("while prices are frozen, a rising line and rising candles turn grey", async () => {
  const frozen = {
    name: "Apple",
    quote: AFTER_HOURS_QUOTE,
    period: "1D",
    onPeriodChange: () => {},
    onKindChange: () => {},
    now: FRIDAY_5_55_PM,
    isFrozen: true,
    onRetry: () => {},
  } as const;
  const screen = await render(
    <StockChart
      {...frozen}
      kind="line"
      status={{
        kind: "ready",
        data: { kind: "line", history: { ...APPLE_DAY, liveRange: undefined } },
      }}
    />,
  );
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });
  await expect.element(chart).toBeInTheDocument();

  expect(getComputedStyle(chart.element().parentElement ?? chart.element()).color).toBe(
    colourOf("--color-chart-flat"),
  );

  await screen.rerender(
    <StockChart
      {...frozen}
      kind="candles"
      status={{ kind: "ready", data: { kind: "candles", candles: APPLE_DAY_CANDLES } }}
    />,
  );
  await expect.poll(() => document.querySelectorAll("svg g:has(> rect)").length).toBe(3);

  const candles = [...document.querySelectorAll("svg g:has(> rect)")];
  expect(candles.map((candle) => getComputedStyle(candle).color)).toEqual([
    colourOf("--color-chart-flat"),
    colourOf("--color-chart-flat"),
    colourOf("--color-chart-flat"),
  ]);
});
