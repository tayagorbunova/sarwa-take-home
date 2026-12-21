import { type ChangeEvent, type PointerEvent, useId, useRef, useState } from "react";
import {
  linearScale,
  nearestIndex,
  niceTicks,
  pathThrough,
  priceRange,
  type Range,
} from "./chart-scale.ts";
import styles from "./price-chart.module.css";
import { useChartBox } from "./use-chart-box.ts";
import { usePinClearing } from "./use-pin-clearing.ts";

export type ChartTone = "gain" | "loss" | "flat";

export type ChartPoint = {
  at: number;
  price: number;
};

export type ChartMark = {
  at: number;
  label: string;
};

export type ChartSelection = {
  hovered: number | null;
  pinned: number | null;
};

export const NO_SELECTION: ChartSelection = { hovered: null, pinned: null };

export type PriceChartProps = {
  label: string;
  summary: string;
  describePoint: (index: number) => string;
  timeTag: (index: number) => string;
  points: readonly ChartPoint[];
  domain: Range;
  timeMarks: readonly ChartMark[];
  baseline?: number;
  tone: ChartTone;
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

type Drag = {
  pointerId: number;
  startX: number;
  moved: boolean;
};

const LABEL_FONT_SIZE = 12;

const EDGE = 8;

const LABEL_ROW = 24;

const CHARACTER_WIDTH = 7;

const TIME_LABEL_SPACING = 40;

const PRICE_LABEL_SPACING = 64;

const PRICE_LABEL_GAP = 12;

const TAG_HEIGHT = 20;

const TAG_PADDING = 6;

const CURSOR_DOT_RADIUS = 3.5;

const TAP_SLOP = 6;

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

function isMouse(event: PointerEvent) {
  return event.pointerType === "mouse";
}

type TimeTagProps = {
  text: string;
  cursorX: number;
  chartWidth: number;
  labelRow: number;
  scale: number;
};

function TimeTag({ text, cursorX, chartWidth, labelRow, scale }: TimeTagProps) {
  const width = (text.length * CHARACTER_WIDTH + 2 * TAG_PADDING) * scale;
  const height = TAG_HEIGHT * scale;
  const center = Math.min(chartWidth - width / 2, Math.max(width / 2, cursorX));

  return (
    <g>
      <rect
        x={center - width / 2}
        y={(labelRow - height) / 2}
        width={width}
        height={height}
        rx={height / 2}
        className={styles.tag}
      />
      <text
        x={center}
        y={labelRow / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        className={styles.tagText}
      >
        {text}
      </text>
    </g>
  );
}

export function PriceChart({
  label,
  summary,
  describePoint,
  timeTag,
  points,
  domain,
  timeMarks,
  baseline,
  tone,
  formatPrice,
  smallestPriceStep,
  selection,
  onSelectionChange,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const summaryId = useId();
  const [spoken, setSpoken] = useState<string | null>(null);
  const box = useChartBox(containerRef);
  const last = points.at(-1);
  const lastIndex = points.length - 1;
  const shownIndex = selection.hovered ?? selection.pinned;
  const keyboardIndex = selection.pinned ?? lastIndex;

  usePinClearing(containerRef, selection.pinned !== null, () => onSelectionChange(NO_SELECTION));

  if (last === undefined) {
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
  const plot = {
    start,
    end,
    top,
    bottom,
    x: linearScale(domain, [start, end]),
    y: linearScale(prices, [bottom, top]),
  };
  const positions = points.map((point) => plot.x.at(point.at));
  const line = pathThrough(
    points.map((point, index) => [positions[index] ?? 0, plot.y.at(point.price)] as const),
  );
  const shownPoint = shownIndex === null ? undefined : points[shownIndex];
  const shownX = shownIndex === null ? undefined : positions[shownIndex];

  function indexAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();

    return nearestIndex(positions, event.clientX - bounds.left);
  }

  function hover(index: number | null) {
    onSelectionChange({ ...selection, hovered: index });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, startX: event.clientX, moved: false };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      hover(indexAt(event));

      return;
    }

    const current = drag.current;

    if (current?.pointerId !== event.pointerId) {
      return;
    }

    if (Math.abs(event.clientX - current.startX) > TAP_SLOP) {
      current.moved = true;
    }

    if (current.moved) {
      hover(indexAt(event));
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      return;
    }

    const current = drag.current;
    drag.current = null;

    if (current?.moved === false) {
      onSelectionChange({ hovered: null, pinned: indexAt(event) });
    } else {
      onSelectionChange(NO_SELECTION);
    }
  }

  function handlePointerCancel() {
    drag.current = null;
    hover(null);
  }

  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      hover(null);
    }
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
    <div
      ref={containerRef}
      dir="ltr"
      className={styles.chart}
      data-tone={tone}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
    >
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

      {box.width > 0 && (
        <svg aria-hidden="true" width={box.width} height={box.height} className={styles.svg}>
          {priceLabels.marks.map((mark) => (
            <g key={mark.price}>
              <line
                x1={plot.start}
                x2={plot.end}
                y1={plot.y.at(mark.price)}
                y2={plot.y.at(mark.price)}
                className={styles.grid}
              />
              <text
                x={0}
                y={plot.y.at(mark.price)}
                dominantBaseline="middle"
                className={styles.label}
              >
                {mark.label}
              </text>
            </g>
          ))}

          {spacedMarks(timeMarks, plot.x.at, box.width, scale).map((mark) => (
            <text
              key={mark.at}
              x={plot.x.at(mark.at)}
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

          <path d={line} className={styles.line} />

          {shownPoint && shownX !== undefined && shownIndex !== null && (
            <>
              <circle
                cx={shownX}
                cy={plot.y.at(shownPoint.price)}
                r={CURSOR_DOT_RADIUS}
                className={styles.dot}
              />
              <TimeTag
                text={timeTag(shownIndex)}
                cursorX={shownX}
                chartWidth={box.width}
                labelRow={labelRow}
                scale={scale}
              />
            </>
          )}
        </svg>
      )}
    </div>
  );
}
