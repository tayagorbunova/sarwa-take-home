import { useState } from "react";
import {
  type ChartMark,
  type ChartPoint,
  type ChartSelection,
  NO_SELECTION,
  PriceChart,
  type PriceChartProps,
} from "@/ui/price-chart/price-chart.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./price-chart-section.module.css";

type Example = Pick<PriceChartProps, "points" | "domain" | "timeMarks" | "baseline" | "tone"> & {
  caption: string;
  width: "wide" | "narrow";
  timeAt: (at: number) => string;
};

const CENT = 0.01;

const FIVE_MINUTES_IN_A_DAY = 288;

const POINTS_BY_2_PM = 217;

const TRADING_DAYS_IN_A_YEAR = 252;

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

function lastIndex(count: number) {
  return Math.max(0, count - 1);
}

const EXAMPLES: readonly Example[] = [
  {
    caption: "A day that rose, by 2 PM, with yesterday’s close dotted",
    points: wavy(POINTS_BY_2_PM, 328.7, 0.04, 1.2),
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 328.73,
    tone: "gain",
    width: "wide",
    timeAt: dayTime,
  },
  {
    caption: "A year that fell",
    points: wavy(TRADING_DAYS_IN_A_YEAR, 412, -0.3, 9),
    domain: [0, lastIndex(TRADING_DAYS_IN_A_YEAR)],
    timeMarks: YEAR_MARKS,
    tone: "loss",
    width: "wide",
    timeAt: yearDate,
  },
  {
    caption: "A week with no change",
    points: [...wavy(120, 54.2, 0, 0.3), { at: 120, price: 54.2 }],
    domain: [0, 120],
    timeMarks: [],
    tone: "flat",
    width: "wide",
    timeAt: weekHour,
  },
  {
    caption: "Stress: a five-figure price, so the price labels are wide",
    points: wavy(POINTS_BY_2_PM, 81_250, 4, 260),
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 81_166.75,
    tone: "gain",
    width: "wide",
    timeAt: dayTime,
  },
  {
    caption: "Stress: a narrow space, so time labels that would crowd are left out",
    points: wavy(TRADING_DAYS_IN_A_YEAR, 96, 0.05, 3),
    domain: [0, lastIndex(TRADING_DAYS_IN_A_YEAR)],
    timeMarks: YEAR_MARKS,
    tone: "gain",
    width: "narrow",
    timeAt: yearDate,
  },
  {
    caption: "Stress: a price that moved less than a cent, so the labels stay a cent apart",
    points: [...wavy(60, 0.5, 0, 0.001), { at: 60, price: 0.5 }],
    domain: [0, 60],
    timeMarks: [],
    tone: "flat",
    width: "wide",
    timeAt: dayTime,
  },
  {
    caption: "Stress: the day’s first price only, a dot at 8 PM",
    points: [{ at: 0, price: 338.63 }],
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 337.76,
    tone: "gain",
    width: "wide",
    timeAt: dayTime,
  },
];

type ExampleChartProps = {
  example: Example;
};

function ExampleChart({ example }: ExampleChartProps) {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const shownIndex = selection.hovered ?? selection.pinned;
  const shown = example.points[shownIndex ?? example.points.length - 1];
  const first = example.points[0];
  const last = example.points.at(-1);
  const readout = shown === undefined ? "" : CENTS.format(shown.price);
  const moment = shownIndex === null ? "latest" : "selected";
  const summary =
    first && last ? `From ${CENTS.format(first.price)} to ${CENTS.format(last.price)}` : "";

  function describePoint(index: number) {
    const point = example.points[index];

    return point === undefined ? "" : `${example.timeAt(point.at)}, ${CENTS.format(point.price)}`;
  }

  function timeTag(index: number) {
    return example.timeAt(example.points[index]?.at ?? 0);
  }

  return (
    <div className={styles[example.width]}>
      <p className={styles.readout}>
        {readout} {moment}
      </p>
      <PriceChart
        label="Price chart"
        summary={summary}
        describePoint={describePoint}
        timeTag={timeTag}
        points={example.points}
        domain={example.domain}
        timeMarks={example.timeMarks}
        baseline={example.baseline}
        tone={example.tone}
        formatPrice={formatPrice}
        smallestPriceStep={CENT}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

export function PriceChartSection() {
  return (
    <GallerySection
      title="Price chart"
      description="A stock’s price over a period, as a line. Round prices label the start side, each with a faint line across, and times run along the bottom; labels that would crowd are left out. A dotted line can mark a price to compare with, such as yesterday’s close. The line is green for a gain, red for a loss and grey for no change. The chart runs left to right in every language. Point at the chart, or drag across it on touch, to see the price at a time; a tap keeps it until you tap outside. With the keyboard, tab to the chart and use the arrow keys. The price above each example stands in for the page’s readout."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <ExampleChart example={example} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
