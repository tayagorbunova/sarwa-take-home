import { useState } from "react";
import { type ChartSelection, NO_SELECTION } from "@/ui/price-chart/chart-selection.ts";
import {
  type ChartCandle,
  type ChartMark,
  type ChartPoint,
  type ChartSeries,
  PriceChart,
  type PriceChartProps,
} from "@/ui/price-chart/price-chart.tsx";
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

const POINTS_BY_2_PM = 217;

const TRADING_DAYS_IN_A_YEAR = 252;

const FIVE_MINUTES_IN_A_CANDLE = 6;

const CANDLES_BY_2_PM = 36;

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
  at: Math.round(((index + 1) * TRADING_DAYS_IN_A_YEAR) / 12),
  label: month,
}));

const DAY_START = Date.UTC(2026, 11, 17, 1);

const YEAR_START = Date.UTC(2026, 0, 2);

const FIVE_MINUTES = 5 * 60 * 1000;

const ONE_HOUR = 60 * 60 * 1000;

const CALENDAR_DAY = 24 * ONE_HOUR;

const DAYS_PER_TRADING_DAY = 365 / TRADING_DAYS_IN_A_YEAR;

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

const HOUR_IN_WEEK = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  hour: "numeric",
  timeZone: "UTC",
});

function dayTime(at: number) {
  return `${CLOCK_TIME.format(DAY_START + at * FIVE_MINUTES)} ET`;
}

function yearDate(at: number) {
  return CALENDAR_DATE.format(YEAR_START + Math.round(at * DAYS_PER_TRADING_DAY) * CALENDAR_DAY);
}

function weekHour(at: number) {
  return HOUR_IN_WEEK.format(Date.UTC(2026, 11, 14, 0) + at * ONE_HOUR);
}

function formatPrice(price: number, step: number) {
  return step >= 1 ? WHOLE_DOLLARS.format(price) : CENTS.format(price);
}

function wavy(length: number, start: number, drift: number, swing: number): ChartPoint[] {
  return Array.from({ length }, (_, index) => ({
    at: index,
    price:
      start + index * drift + Math.sin(index / 9) * swing + Math.sin(index * 1.7) * swing * 0.08,
  }));
}

function candlesFrom(points: readonly ChartPoint[], perCandle: number, slot: number) {
  const candles: ChartCandle[] = [];

  for (let first = 0; first < points.length; first += perCandle) {
    const prices = points.slice(first, first + perCandle).map((point) => point.price);

    candles.push({
      start: (first / perCandle) * slot,
      open: prices[0] ?? 0,
      high: Math.max(...prices),
      low: Math.min(...prices),
      close: prices.at(-1) ?? 0,
    });
  }

  return candles;
}

function dayCandles(count: number, start: number, drift: number, swing: number) {
  return candlesFrom(
    wavy(count * FIVE_MINUTES_IN_A_CANDLE, start, drift, swing),
    FIVE_MINUTES_IN_A_CANDLE,
    FIVE_MINUTES_IN_A_CANDLE,
  );
}

function lastIndex(count: number) {
  return Math.max(0, count - 1);
}

const EXAMPLES: readonly Example[] = [
  {
    caption: "A day that rose, with yesterday’s close dotted",
    series: { kind: "line", points: wavy(POINTS_BY_2_PM, 328.7, 0.04, 1.2), tone: "gain" },
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 328.73,
    timeAt: dayTime,
  },
  {
    caption: "A year that fell",
    series: { kind: "line", points: wavy(TRADING_DAYS_IN_A_YEAR, 412, -0.3, 9), tone: "loss" },
    domain: [0, lastIndex(TRADING_DAYS_IN_A_YEAR)],
    timeMarks: YEAR_MARKS,
    timeAt: yearDate,
  },
  {
    caption: "No change",
    series: {
      kind: "line",
      points: [...wavy(120, 54.2, 0, 0.3), { at: 120, price: 54.2 }],
      tone: "flat",
    },
    domain: [0, 120],
    timeMarks: [],
    timeAt: weekHour,
  },
  {
    caption: "Candles, 30 minutes each",
    series: {
      kind: "candles",
      colouring: "by direction",
      candles: dayCandles(CANDLES_BY_2_PM, 328.7, 0.04, 1.2),
      slot: FIVE_MINUTES_IN_A_CANDLE,
    },
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 328.73,
    timeAt: dayTime,
  },
  {
    caption: "Candles while prices are frozen",
    series: {
      kind: "candles",
      candles: dayCandles(CANDLES_BY_2_PM, 328.7, 0.04, 1.2),
      colouring: "grey",
      slot: FIVE_MINUTES_IN_A_CANDLE,
    },
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 328.73,
    timeAt: dayTime,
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
    </GalleryExamples>
  );
}
