import { useState } from "react";
import { type ChartSelection, NO_SELECTION } from "@/ui/price-chart/chart-selection.ts";
import { LoadingLine } from "@/ui/price-chart/loading-line.tsx";
import {
  type ChartCandle,
  type ChartMark,
  type ChartPoint,
  type ChartSeries,
  PriceChart,
  type PriceChartProps,
} from "@/ui/price-chart/price-chart.tsx";
import { FALLING_YEAR_PRICES, RISING_DAY, UNCHANGED_DAY } from "./example-prices.ts";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./price-chart-examples.module.css";

type ExampleSeries =
  | Omit<Extract<ChartSeries, { kind: "line" }>, "timeTag">
  | Omit<Extract<ChartSeries, { kind: "candles" }>, "box">;

type Example = Pick<PriceChartProps, "domain" | "timeMarks" | "baseline"> & {
  caption: string;
  series: ExampleSeries;
  timeAt: (at: number) => string;
};

const CENT = 0.01;

const FIVE_MINUTES_IN_A_DAY = 288;

const FIVE_MINUTES_IN_A_CANDLE = 6;

const CANDLE_PARTS = [
  { key: "open", label: "Open" },
  { key: "high", label: "High" },
  { key: "low", label: "Low" },
  { key: "close", label: "Close" },
] as const;

const WHOLE_DOLLARS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const CENTS = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const DAY_MARKS: readonly ChartMark[] = [
  { at: 48, label: "12 AM" },
  { at: 120, label: "6 AM" },
  { at: 192, label: "12 PM" },
  { at: 264, label: "6 PM" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

const YEAR_MARKS: readonly ChartMark[] = MONTHS.map((month, index) => ({
  at: Math.round(((index + 1) * FALLING_YEAR_PRICES.length) / 12),
  label: month,
}));

const DAY_START = Date.UTC(2026, 11, 17, 1);

const YEAR_START = Date.UTC(2025, 11, 2);

const FIVE_MINUTES = 5 * 60 * 1000;

const ONE_HOUR = 60 * 60 * 1000;

const CALENDAR_DAY = 24 * ONE_HOUR;

const DAYS_PER_TRADING_DAY = 365 / FALLING_YEAR_PRICES.length;

const CLOCK_TIME = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
});

const CALENDAR_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function dayTime(at: number) {
  return `${CLOCK_TIME.format(DAY_START + at * FIVE_MINUTES)} ET`;
}

function yearDate(at: number) {
  return CALENDAR_DATE.format(YEAR_START + Math.round(at * DAYS_PER_TRADING_DAY) * CALENDAR_DAY);
}

function formatPrice(price: number, step: number) {
  return step >= 1 ? WHOLE_DOLLARS.format(price) : CENTS.format(price);
}

function pointsFrom(prices: readonly number[]): ChartPoint[] {
  return prices.map((price, at) => ({ at, price }));
}

function candlesFrom(prices: readonly number[]): ChartCandle[] {
  const candles: ChartCandle[] = [];
  const lastFullStart = prices.length - FIVE_MINUTES_IN_A_CANDLE;

  for (let start = 0; start <= lastFullStart; start += FIVE_MINUTES_IN_A_CANDLE) {
    const inCandle = prices.slice(start, start + FIVE_MINUTES_IN_A_CANDLE);

    candles.push({
      start,
      open: inCandle[0] ?? 0,
      high: Math.max(...inCandle),
      low: Math.min(...inCandle),
      close: inCandle.at(-1) ?? 0,
    });
  }

  return candles;
}

const DAY_AXIS = {
  domain: [0, FIVE_MINUTES_IN_A_DAY],
  timeMarks: DAY_MARKS,
  timeAt: dayTime,
} satisfies Partial<Example>;

const RISING_DAY_CANDLES = candlesFrom(RISING_DAY.prices);

const EXAMPLES: readonly Example[] = [
  {
    ...DAY_AXIS,
    caption: "A day that rose, with yesterday’s close dotted",
    series: { kind: "line", points: pointsFrom(RISING_DAY.prices), tone: "gain" },
    baseline: RISING_DAY.previousClose,
  },
  {
    caption: "A year that fell",
    series: { kind: "line", points: pointsFrom(FALLING_YEAR_PRICES), tone: "loss" },
    domain: [0, FALLING_YEAR_PRICES.length - 1],
    timeMarks: YEAR_MARKS,
    timeAt: yearDate,
  },
  {
    ...DAY_AXIS,
    caption: "No change",
    series: { kind: "line", points: pointsFrom(UNCHANGED_DAY.prices), tone: "flat" },
    baseline: UNCHANGED_DAY.previousClose,
  },
  {
    ...DAY_AXIS,
    caption: "Candles, 30 minutes each",
    series: {
      kind: "candles",
      colouring: "by direction",
      candles: RISING_DAY_CANDLES,
      slot: FIVE_MINUTES_IN_A_CANDLE,
    },
    baseline: RISING_DAY.previousClose,
  },
  {
    ...DAY_AXIS,
    caption: "Candles while prices are frozen",
    series: {
      kind: "candles",
      colouring: "grey",
      candles: RISING_DAY_CANDLES,
      slot: FIVE_MINUTES_IN_A_CANDLE,
    },
    baseline: RISING_DAY.previousClose,
  },
];

type ExampleChartProps = {
  example: Example;
};

function closingPrices(series: ExampleSeries) {
  if (series.kind === "line") {
    return series.points.map((point) => point.price);
  }

  return series.candles.map((candle) => candle.close);
}

function places(series: ExampleSeries) {
  if (series.kind === "line") {
    return series.points.map((point) => point.at);
  }

  return series.candles.map((candle) => candle.start);
}

type CandleBoxProps = {
  candle: ChartCandle;
  time: string;
};

function CandleBox({ candle, time }: CandleBoxProps) {
  return (
    <div className={styles.candleBox}>
      <p className={styles.boxTime}>{time}</p>
      <dl className={styles.boxPrices}>
        {CANDLE_PARTS.map((part) => (
          <div key={part.key} className={styles.boxPrice}>
            <dt>{part.label}</dt>
            <dd>{CENTS.format(candle[part.key])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function chartSeries(example: Example): ChartSeries {
  const series = example.series;

  if (series.kind === "line") {
    return { ...series, timeTag: (index) => example.timeAt(series.points[index]?.at ?? 0) };
  }

  return {
    ...series,
    box: (index) => {
      const candle = series.candles[index];

      return candle && <CandleBox candle={candle} time={example.timeAt(candle.start)} />;
    },
  };
}

function ExampleChart({ example }: ExampleChartProps) {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const shownIndex = selection.hovered ?? selection.pinned;
  const prices = closingPrices(example.series);
  const shown = prices[shownIndex ?? prices.length - 1];
  const first = prices[0];
  const last = prices.at(-1);
  const readout = shown === undefined ? "" : CENTS.format(shown);
  const moment = shownIndex === null ? "latest" : "selected";
  const summary =
    first !== undefined && last !== undefined
      ? `From ${CENTS.format(first)} to ${CENTS.format(last)}`
      : "";

  function describePoint(index: number) {
    const at = places(example.series)[index];
    const price = prices[index];

    return at === undefined || price === undefined
      ? ""
      : `${example.timeAt(at)}, ${CENTS.format(price)}`;
  }

  return (
    <div className={styles.chart}>
      <p className={styles.readout}>
        {readout} {moment}
      </p>
      <PriceChart
        label="Price chart"
        summary={summary}
        describePoint={describePoint}
        series={chartSeries(example)}
        domain={example.domain}
        timeMarks={example.timeMarks}
        baseline={example.baseline}
        formatPrice={formatPrice}
        smallestPriceStep={CENT}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

export function PriceChartExamples() {
  return (
    <GalleryExamples layout="stack">
      {EXAMPLES.map((example) => (
        <GalleryExample key={example.caption} caption={example.caption}>
          <ExampleChart example={example} />
        </GalleryExample>
      ))}
      <GalleryExample caption="Loading">
        <div className={styles.chart}>
          <LoadingLine />
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
