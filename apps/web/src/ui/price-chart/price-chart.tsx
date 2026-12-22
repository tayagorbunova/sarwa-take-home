import { useDirection } from "@base-ui/react/direction-provider";
import { type ChangeEvent, type ReactNode, useId, useRef, useState } from "react";
import { useIsPhone } from "@/shared/use-is-phone.ts";
import { type CandleColouring, CandleMarks } from "./candle-marks.tsx";
import { type ChartSelection, NO_SELECTION } from "./chart-selection.ts";
import { labelWidth, linearScale, niceTicks, priceRange, type Range } from "./chart-scale.ts";
import { LineMarks } from "./line-marks.tsx";
import { PointBox } from "./point-box.tsx";
import styles from "./price-chart.module.css";
import { useChartPointer } from "./use-chart-pointer.ts";
import { useElementSize } from "./use-element-size.ts";
import { usePinClearing } from "./use-pin-clearing.ts";

export type ChartTone = "gain" | "loss" | "flat";

export type ChartPoint = {
  at: number;
  price: number;
};

export type ChartCandle = {
  start: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type ChartSeries =
  | {
      kind: "line";
      points: readonly ChartPoint[];
      liveRange?: Range;
      tone: ChartTone;
      timeTag: (index: number) => string;
    }
  | {
      kind: "candles";
      candles: readonly ChartCandle[];
      colouring: CandleColouring;
      slot: number;
      box: (index: number) => ReactNode;
    };

export type ChartMark = {
  at: number;
  label: string;
};

export type PriceChartProps = {
  label: string;
  summary: string;
  describePoint: (index: number) => string;
  series: ChartSeries;
  domain: Range;
  timeMarks: readonly ChartMark[];
  baseline?: number;
  formatPrice: (price: number, step: number) => string;
  smallestPriceStep: number;
  selection: ChartSelection;
  onSelectionChange: (selection: ChartSelection) => void;
};

type PriceMark = {
  price: number;
  label: string;
};

type PriceFormat = Pick<PriceChartProps, "formatPrice" | "smallestPriceStep">;

const LABEL_FONT_SIZE = 12;

const EDGE = 8;

const LABEL_ROW = 24;

const TIME_LABEL_SPACING = 40;

const PRICE_LABEL_SPACING = 64;

const PRICE_LABEL_GAP = 12;

function priceAxis(prices: Range, plotHeight: number, format: PriceFormat, textScale: number) {
  const count = Math.max(2, Math.round(plotHeight / (PRICE_LABEL_SPACING * textScale)));
  const ticks = niceTicks(prices, count, format.smallestPriceStep);
  const marks: PriceMark[] = ticks.values.map((price) => ({
    price,
    label: format.formatPrice(price, ticks.step),
  }));
  const widest = Math.max(0, ...marks.map((mark) => labelWidth(mark.label, textScale)));

  return { marks, width: widest + PRICE_LABEL_GAP * textScale };
}

function spacedMarks(
  marks: readonly ChartMark[],
  at: (value: number) => number,
  width: number,
  textScale: number,
) {
  const kept: ChartMark[] = [];

  for (const mark of marks) {
    const center = at(mark.at);
    const halfWidth = labelWidth(mark.label, textScale) / 2;
    const previous = kept.at(-1);
    const fits = center - halfWidth >= 0 && center + halfWidth <= width;
    const spaced =
      previous === undefined || center - at(previous.at) >= TIME_LABEL_SPACING * textScale;

    if (fits && spaced) {
      kept.push(mark);
    }
  }

  return kept;
}

function seriesPrices(series: ChartSeries) {
  if (series.kind === "line") {
    const prices = series.points.map((point) => point.price);

    return {
      settled: prices.slice(0, -1),
      live: [...prices.slice(-1), ...(series.liveRange ?? [])],
    };
  }

  const extremes = series.candles.map((candle) => [candle.high, candle.low]);

  return { settled: extremes.slice(0, -1).flat(), live: extremes.slice(-1).flat() };
}

function seriesPlaces(series: ChartSeries) {
  if (series.kind === "line") {
    return series.points.map((point) => point.at);
  }

  return series.candles.map((candle) => candle.start + series.slot / 2);
}

export function PriceChart({
  label,
  summary,
  describePoint,
  series,
  domain,
  timeMarks,
  baseline,
  formatPrice,
  smallestPriceStep,
  selection,
  onSelectionChange,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const summaryId = useId();
  const direction = useDirection();
  const [spoken, setSpoken] = useState<string | null>(null);
  const size = useElementSize(containerRef);
  const showsPriceLabels = !useIsPhone();
  const places = seriesPlaces(series);
  const lastIndex = places.length - 1;
  const tone = series.kind === "line" ? series.tone : undefined;
  const shownIndex = selection.hovered ?? selection.pinned;
  const keyboardIndex = selection.pinned ?? lastIndex;

  usePinClearing(containerRef, selection.pinned !== null, () => onSelectionChange(NO_SELECTION));

  const textScale = size.fontSize / LABEL_FONT_SIZE;
  const labelRow = LABEL_ROW * textScale;
  const extremes = seriesPrices(series);
  const prices = priceRange(
    baseline === undefined ? extremes.settled : [...extremes.settled, baseline],
    extremes.live,
  );
  const top = EDGE + labelRow;
  const bottom = Math.max(top, size.height - EDGE - labelRow);
  const priceLabels = priceAxis(
    prices,
    bottom - top,
    { formatPrice, smallestPriceStep },
    textScale,
  );
  const start = showsPriceLabels ? priceLabels.width : 0;
  const end = Math.max(start, size.width);
  const plot = {
    start,
    end,
    top,
    bottom,
    x: linearScale(domain, [start, end]),
    y: linearScale(prices, [bottom, top]),
  };
  const positions = places.map(plot.x.at);
  const shownX = shownIndex === null ? undefined : positions[shownIndex];
  const pointer = useChartPointer({ positions, selection, onSelectionChange });

  function slotWidth(slot: number) {
    return Math.abs(plot.x.at(domain[0] + slot) - plot.x.at(domain[0]));
  }

  function choose(index: number) {
    setSpoken(describePoint(index));
    onSelectionChange({ hovered: null, pinned: index });
  }

  function handleRangeChange(event: ChangeEvent<HTMLInputElement>) {
    choose(Number(event.currentTarget.value));
  }

  function handleRangeBlur() {
    setSpoken(null);
    onSelectionChange(NO_SELECTION);
  }

  return (
    <div ref={containerRef} dir="ltr" className={styles.chart} data-tone={tone} {...pointer}>
      <input
        type="range"
        className={styles.range}
        min={0}
        max={lastIndex}
        step={1}
        value={keyboardIndex}
        aria-label={label}
        aria-valuetext={spoken ?? describePoint(keyboardIndex)}
        aria-describedby={summaryId}
        onFocus={() => choose(keyboardIndex)}
        onChange={handleRangeChange}
        onBlur={handleRangeBlur}
      />
      <p id={summaryId} hidden>
        {summary}
      </p>

      {size.width > 0 && (
        <svg aria-hidden="true" width={size.width} height={size.height} className={styles.svg}>
          {priceLabels.marks.map((mark) => (
            <g key={mark.price}>
              <line
                x1={plot.start}
                x2={plot.end}
                y1={plot.y.at(mark.price)}
                y2={plot.y.at(mark.price)}
                className={styles.grid}
              />
              {showsPriceLabels && (
                <text
                  x={0}
                  y={plot.y.at(mark.price)}
                  dominantBaseline="middle"
                  className={styles.label}
                >
                  {mark.label}
                </text>
              )}
            </g>
          ))}

          {spacedMarks(timeMarks, plot.x.at, size.width, textScale).map((mark) => (
            <text
              key={mark.at}
              x={plot.x.at(mark.at)}
              y={size.height - labelRow / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              direction={direction}
              className={styles.label}
            >
              {mark.label}
            </text>
          ))}

          {baseline !== undefined && (
            <line
              x1={plot.start}
              x2={plot.end}
              y1={plot.y.at(baseline)}
              y2={plot.y.at(baseline)}
              className={styles.baseline}
            />
          )}

          {shownX !== undefined && (
            <line
              x1={shownX}
              x2={shownX}
              y1={plot.top - EDGE}
              y2={plot.bottom + EDGE}
              className={styles.cursor}
            />
          )}

          {series.kind === "line" && (
            <LineMarks
              points={series.points}
              positions={positions}
              y={plot.y}
              shownIndex={shownIndex}
              timeTag={series.timeTag}
              chartWidth={size.width}
              labelRow={labelRow}
              textScale={textScale}
            />
          )}

          {series.kind === "candles" && (
            <CandleMarks
              candles={series.candles}
              colouring={series.colouring}
              centers={positions}
              slotWidth={slotWidth(series.slot)}
              y={plot.y}
            />
          )}
        </svg>
      )}

      {series.kind === "candles" && shownIndex !== null && shownX !== undefined && (
        <PointBox
          cursorX={shownX}
          plotStart={plot.start}
          plotEnd={plot.end}
          plotTop={plot.top}
          chartWidth={size.width}
          textScale={textScale}
        >
          {series.box(shownIndex)}
        </PointBox>
      )}
    </div>
  );
}
