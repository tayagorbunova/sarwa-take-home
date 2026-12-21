import {
  type ChartMark,
  type ChartPoint,
  PriceChart,
  type PriceChartProps,
} from "@/ui/price-chart/price-chart.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./price-chart-section.module.css";

type Example = Pick<PriceChartProps, "points" | "domain" | "timeMarks" | "baseline" | "tone"> & {
  caption: string;
  width: "wide" | "narrow";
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
  },
  {
    caption: "A year that fell",
    points: wavy(TRADING_DAYS_IN_A_YEAR, 412, -0.3, 9),
    domain: [0, lastIndex(TRADING_DAYS_IN_A_YEAR)],
    timeMarks: YEAR_MARKS,
    tone: "loss",
    width: "wide",
  },
  {
    caption: "A week with no change",
    points: [...wavy(120, 54.2, 0, 0.3), { at: 120, price: 54.2 }],
    domain: [0, 120],
    timeMarks: [],
    tone: "flat",
    width: "wide",
  },
  {
    caption: "Stress: a five-figure price, so the price labels are wide",
    points: wavy(POINTS_BY_2_PM, 81_250, 4, 260),
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 81_166.75,
    tone: "gain",
    width: "wide",
  },
  {
    caption: "Stress: a narrow space, so time labels that would crowd are left out",
    points: wavy(TRADING_DAYS_IN_A_YEAR, 96, 0.05, 3),
    domain: [0, lastIndex(TRADING_DAYS_IN_A_YEAR)],
    timeMarks: YEAR_MARKS,
    tone: "gain",
    width: "narrow",
  },
  {
    caption: "Stress: a price that moved less than a cent, so the labels stay a cent apart",
    points: [...wavy(60, 0.5, 0, 0.001), { at: 60, price: 0.5 }],
    domain: [0, 60],
    timeMarks: [],
    tone: "flat",
    width: "wide",
  },
  {
    caption: "Stress: the day’s first price only, a dot at 8 PM",
    points: [{ at: 0, price: 338.63 }],
    domain: [0, FIVE_MINUTES_IN_A_DAY],
    timeMarks: DAY_MARKS,
    baseline: 337.76,
    tone: "gain",
    width: "wide",
  },
];

export function PriceChartSection() {
  return (
    <GallerySection
      title="Price chart"
      description="A stock’s price over a period, as a line. Round prices label the start side, each with a faint line across, and times run along the bottom; labels that would crowd are left out. A dotted line can mark a price to compare with, such as yesterday’s close. The line is green for a gain, red for a loss and grey for no change. The chart runs left to right in every language."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <div className={styles[example.width]}>
              <PriceChart
                points={example.points}
                domain={example.domain}
                timeMarks={example.timeMarks}
                baseline={example.baseline}
                tone={example.tone}
                formatPrice={formatPrice}
                smallestPriceStep={CENT}
              />
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
