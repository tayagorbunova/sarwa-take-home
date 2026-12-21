import type {
  CandleHistory,
  HistoryPoint,
  Period,
  Quote,
  Session,
  TradingDay,
} from "@sarwa-take-home/contracts";
import { useState } from "react";
import { type ChartKind, type ChartStatus, StockChart } from "@/features/stock-chart";
import type { LoadedHistory } from "@/market/live-tip.ts";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./stock-chart-section.module.css";

type Example = {
  caption: string;
  name: string;
  quote: Quote;
  period: Period;
  kind: ChartKind;
  status: ChartStatus;
  isFrozen?: boolean;
  width: "page" | "phone";
};

const MINUTE = 60_000;

const DAY_START = Date.UTC(2026, 11, 18, 1, 0);

const FRIDAY_5_55_PM = Date.UTC(2026, 11, 18, 22, 55);

const FIVE_MINUTES = 5 * MINUTE;

const POINTS_BY_5_55_PM = 264;

const PRE_MARKET_FROM = 96;

const REGULAR_FROM = 162;

const AFTER_HOURS_FROM = 241;

const POINTS_PER_CANDLE = 6;

const TRADING_DAYS_IN_A_YEAR = 252;

const CALENDAR_DAYS_PER_TRADING_DAY = 365 / TRADING_DAYS_IN_A_YEAR;

const DAY = 24 * 60 * MINUTE;

const FRIDAY: TradingDay = {
  date: "2026-12-18",
  start: DAY_START,
  regularClose: Date.UTC(2026, 11, 18, 21),
  end: Date.UTC(2026, 11, 19, 1),
};

const APPLE: Quote = {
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

const BERKSHIRE: Quote = {
  symbol: "BRK.A",
  price: "712345.67",
  time: FRIDAY_5_55_PM,
  session: "after-hours",
  regularSession: {
    date: "2026-12-18",
    open: "708120.15",
    high: "712345.67",
    low: "707900.00",
    close: "711000.00",
    previousClose: "708120.15",
    volume: 1234,
  },
};

function sessionAt(index: number): Session {
  if (index >= AFTER_HOURS_FROM) {
    return "after-hours";
  }

  if (index >= REGULAR_FROM) {
    return "regular";
  }

  return index >= PRE_MARKET_FROM ? "pre-market" : "overnight";
}

function wavy(index: number, count: number, from: number, to: number, swing: number) {
  return from + ((to - from) * index) / (count - 1) + Math.sin(index / 9) * swing;
}

function dayHistory(from: number, to: number, swing: number): LoadedHistory {
  return {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    points: Array.from({ length: POINTS_BY_5_55_PM }, (_, index) => ({
      time: DAY_START + index * FIVE_MINUTES,
      price: wavy(index, POINTS_BY_5_55_PM, from, to, swing).toFixed(2),
      session: sessionAt(index),
    })),
    nextPointAt: FRIDAY_5_55_PM + FIVE_MINUTES,
    liveRange: undefined,
  };
}

function yearHistory(): LoadedHistory {
  return {
    symbol: "AAPL",
    period: "1Y",
    points: Array.from({ length: TRADING_DAYS_IN_A_YEAR }, (_, index) => ({
      time:
        FRIDAY_5_55_PM -
        Math.round((TRADING_DAYS_IN_A_YEAR - 1 - index) * CALENDAR_DAYS_PER_TRADING_DAY) * DAY,
      price: wavy(index, TRADING_DAYS_IN_A_YEAR, 250, 338.36, 9).toFixed(2),
      session: "regular",
    })),
    nextPointAt: null,
    liveRange: undefined,
  };
}

function candlesFrom(points: readonly HistoryPoint[]): CandleHistory {
  const candles = [];

  for (let first = 0; first < points.length; first += POINTS_PER_CANDLE) {
    const group = points.slice(first, first + POINTS_PER_CANDLE);
    const prices = group.map((point) => Number(point.price));

    candles.push({
      time: group[0]?.time ?? 0,
      open: group[0]?.price ?? "0.00",
      high: Math.max(...prices).toFixed(2),
      low: Math.min(...prices).toFixed(2),
      close: group.at(-1)?.price ?? "0.00",
    });
  }

  return {
    symbol: "AAPL",
    period: "1D",
    day: FRIDAY,
    length: "PT30M",
    candles,
    lastCandleEndsAt: FRIDAY_5_55_PM + FIVE_MINUTES,
    time: FRIDAY_5_55_PM,
  };
}

const APPLE_DAY = dayHistory(329, 338.36, 0.9);

const APPLE_YEAR = yearHistory();

const APPLE_DAY_CANDLES = candlesFrom(APPLE_DAY.points);

const BERKSHIRE_DAY = {
  ...dayHistory(708_120, 712_345.67, 900),
  symbol: "BRK.A",
};

const NO_TRADES: CandleHistory = { ...APPLE_DAY_CANDLES, candles: [], lastCandleEndsAt: null };

function interactiveStatus(period: Period, kind: ChartKind): ChartStatus {
  if (period === "1D" && kind === "line") {
    return { kind: "ready", data: { kind: "line", history: APPLE_DAY } };
  }

  if (period === "1D") {
    return { kind: "ready", data: { kind: "candles", candles: APPLE_DAY_CANDLES } };
  }

  if (period === "1Y" && kind === "line") {
    return { kind: "ready", data: { kind: "line", history: APPLE_YEAR } };
  }

  return { kind: "loading" };
}

const EXAMPLES: readonly Example[] = [
  {
    caption: "Loading: the price shows, and the chart’s place stays",
    name: "Apple",
    quote: APPLE,
    period: "1D",
    kind: "line",
    status: { kind: "loading" },
    width: "page",
  },
  {
    caption: "Couldn’t load the chart",
    name: "Apple",
    quote: APPLE,
    period: "1M",
    kind: "line",
    status: { kind: "failed" },
    width: "page",
  },
  {
    caption: "Candles before the day’s first trade",
    name: "Apple",
    quote: APPLE,
    period: "1D",
    kind: "candles",
    status: { kind: "ready", data: { kind: "candles", candles: NO_TRADES } },
    width: "page",
  },
  {
    caption: "Frozen while the connection is down: the chart and prices turn grey",
    name: "Apple",
    quote: APPLE,
    period: "1D",
    kind: "line",
    status: { kind: "ready", data: { kind: "line", history: APPLE_DAY } },
    isFrozen: true,
    width: "page",
  },
  {
    caption: "Stress: a six-figure price at the narrowest phone",
    name: "Berkshire Hathaway",
    quote: BERKSHIRE,
    period: "1D",
    kind: "line",
    status: { kind: "ready", data: { kind: "line", history: BERKSHIRE_DAY } },
    width: "phone",
  },
];

function InteractiveExample() {
  const [period, setPeriod] = useState<Period>("1D");
  const [kind, setKind] = useState<ChartKind>("line");

  return (
    <div className={styles.frame} data-width="page">
      <StockChart
        name="Apple"
        quote={APPLE}
        period={period}
        onPeriodChange={setPeriod}
        kind={kind}
        onKindChange={setKind}
        status={interactiveStatus(period, kind)}
        now={FRIDAY_5_55_PM}
        isFrozen={false}
        onRetry={() => {}}
      />
    </div>
  );
}

export function StockChartSection() {
  return (
    <GallerySection
      title="Stock chart"
      description="The stock page’s price, chart, periods and Line/Candles switch. Hover, drag or use the arrow keys on the chart to read a point. On 1D, an after-hours point measures from the 4 PM close, like the after-hours line; other points measure from the previous close. Switching period or type fades the chart in."
    >
      <GalleryExamples layout="column">
        <GalleryExample caption="Try it: 1D, 1Y and 1D candles have data; other choices stay loading. After hours on Friday.">
          <InteractiveExample />
        </GalleryExample>
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <div className={styles.frame} data-width={example.width}>
              <StockChart
                name={example.name}
                quote={example.quote}
                period={example.period}
                onPeriodChange={() => {}}
                kind={example.kind}
                onKindChange={() => {}}
                status={example.status}
                now={FRIDAY_5_55_PM}
                isFrozen={example.isFrozen ?? false}
                onRetry={() => {}}
              />
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
