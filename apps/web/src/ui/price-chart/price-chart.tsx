import { useRef } from "react";
import { linearScale, niceTicks, pathThrough, priceRange, type Range } from "./chart-scale.ts";
import styles from "./price-chart.module.css";
import { useChartBox } from "./use-chart-box.ts";

export type ChartTone = "gain" | "loss" | "flat";

export type ChartPoint = {
  at: number;
  price: number;
};

export type ChartMark = {
  at: number;
  label: string;
};

export type PriceChartProps = {
  points: readonly ChartPoint[];
  domain: Range;
  timeMarks: readonly ChartMark[];
  baseline?: number;
  tone: ChartTone;
  formatPrice: (price: number, step: number) => string;
  smallestPriceStep: number;
};

type PriceMark = {
  price: number;
  label: string;
};

const LABEL_FONT_SIZE = 12;

const EDGE = 8;

const LABEL_ROW = 24;

const CHARACTER_WIDTH = 7;

const TIME_LABEL_SPACING = 40;

const PRICE_LABEL_SPACING = 64;

const PRICE_LABEL_GAP = 12;

type PriceFormat = Pick<PriceChartProps, "formatPrice" | "smallestPriceStep">;

function priceAxis(prices: Range, plotHeight: number, format: PriceFormat, scale: number) {
  const count = Math.max(2, Math.round(plotHeight / (PRICE_LABEL_SPACING * scale)));
  const ticks = niceTicks(prices, count, format.smallestPriceStep);
  const marks: PriceMark[] = ticks.values.map((price) => ({
    price,
    label: format.formatPrice(price, ticks.step),
  }));
  const longest = Math.max(0, ...marks.map((mark) => mark.label.length));

  return { marks, width: (longest * CHARACTER_WIDTH + PRICE_LABEL_GAP) * scale };
}

function spacedMarks(
  marks: readonly ChartMark[],
  at: (value: number) => number,
  width: number,
  scale: number,
) {
  const kept: ChartMark[] = [];

  for (const mark of marks) {
    const center = at(mark.at);
    const halfWidth = (mark.label.length * CHARACTER_WIDTH * scale) / 2;
    const previous = kept.at(-1);
    const fits = center - halfWidth >= 0 && center + halfWidth <= width;
    const spaced = previous === undefined || center - at(previous.at) >= TIME_LABEL_SPACING * scale;

    if (fits && spaced) {
      kept.push(mark);
    }
  }

  return kept;
}

export function PriceChart({
  points,
  domain,
  timeMarks,
  baseline,
  tone,
  formatPrice,
  smallestPriceStep,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const box = useChartBox(containerRef);
  const last = points.at(-1);

  if (box.width === 0 || last === undefined) {
    return <div ref={containerRef} dir="ltr" className={styles.chart} data-tone={tone} />;
  }

  const scale = box.fontSize / LABEL_FONT_SIZE;
  const labelRow = LABEL_ROW * scale;
  const settled = points.slice(0, -1).map((point) => point.price);
  const prices = priceRange(baseline === undefined ? settled : [...settled, baseline], [
    last.price,
  ]);
  const top = EDGE + labelRow;
  const bottom = Math.max(top, box.height - EDGE - labelRow);
  const priceLabels = priceAxis(prices, bottom - top, { formatPrice, smallestPriceStep }, scale);
  const start = priceLabels.width;
  const end = Math.max(start, box.width);
  const x = linearScale(domain, [start, end]);
  const y = linearScale(prices, [bottom, top]);
  const line = pathThrough(points.map((point) => [x.at(point.at), y.at(point.price)] as const));

  return (
    <div ref={containerRef} dir="ltr" className={styles.chart} data-tone={tone}>
      <svg aria-hidden="true" width={box.width} height={box.height} className={styles.svg}>
        {priceLabels.marks.map((mark) => (
          <g key={mark.price}>
            <line
              x1={start}
              x2={end}
              y1={y.at(mark.price)}
              y2={y.at(mark.price)}
              className={styles.grid}
            />
            <text x={0} y={y.at(mark.price)} dominantBaseline="middle" className={styles.label}>
              {mark.label}
            </text>
          </g>
        ))}

        {spacedMarks(timeMarks, x.at, box.width, scale).map((mark) => (
          <text
            key={mark.at}
            x={x.at(mark.at)}
            y={box.height - labelRow / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            className={styles.label}
          >
            {mark.label}
          </text>
        ))}

        {baseline !== undefined && (
          <line
            x1={start}
            x2={end}
            y1={y.at(baseline)}
            y2={y.at(baseline)}
            className={styles.baseline}
          />
        )}

        <path d={line} className={styles.line} />
      </svg>
    </div>
  );
}
