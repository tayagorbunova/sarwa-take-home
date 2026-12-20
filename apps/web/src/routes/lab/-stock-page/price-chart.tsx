import {
  type ChangeEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react";
import type { CandleHistory } from "@/routes/lab/-mock/mock-candles.ts";
import type { History } from "@/routes/lab/-mock/mock-history.ts";
import type { Direction } from "@/routes/lab/-stock-list/format.ts";
import { type CandleLook, CandleMarks } from "./candle-marks.tsx";
import { linearScale, niceTicks, pathThrough, priceRange, type Range } from "./chart-scale.ts";
import styles from "./price-chart.module.css";
import hidden from "./visually-hidden.module.css";
import { type Mark, timeAxis } from "./time-axis.ts";
import { useElementSize } from "./use-element-size.ts";

export type ChartSelection = {
  hovered: number | null;
  pinned: number | null;
};

export const NO_SELECTION: ChartSelection = { hovered: null, pinned: null };

export type PointBox = {
  place: "cursor" | "corner";
  render: (index: number) => ReactNode;
};

export type ChartSeries =
  | { kind: "line"; history: History; fill: boolean }
  | { kind: "candles"; history: CandleHistory; look: CandleLook };

type PriceChartProps = {
  label: string;
  summary: string;
  describePoint: (index: number) => string;
  timeTag: (index: number) => string;
  pointBox?: PointBox;
  series: ChartSeries;
  baseline: number;
  showBaseline: boolean;
  direction: Direction;
  timeLabels: boolean;
  priceLabels: boolean;
  selection: ChartSelection;
  onSelectionChange: (selection: ChartSelection) => void;
};

type Drag = {
  pointerId: number;
  startX: number;
  moved: boolean;
};

const EDGE = 8;

const LABEL_ROW = 24;

const LABEL_CHARACTER_WIDTH = 7;

const MIN_LABEL_SPACING = 40;

const TAP_SLOP = 6;

const CURSOR_DOT_RADIUS = 3.5;

const PRICE_LABEL_SPACING = 64;

const PRICE_LABEL_GAP = 12;

const WHOLE_DOLLARS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const CENTS = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const CENT = 0.01;

const NO_PRICE_AXIS = { marks: [], width: 0 };

const TAG_HEIGHT = 20;

const TAG_PADDING = 6;

const BOX_GAP = 12;

type Tag = {
  text: string;
  centerX: number;
  width: number;
};

function tagAt(text: string, cursorX: number, chartWidth: number): Tag {
  const width = text.length * LABEL_CHARACTER_WIDTH + 2 * TAG_PADDING;
  const centerX = Math.min(chartWidth - width / 2, Math.max(width / 2, cursorX));

  return { text, centerX, width };
}

function HoverTime({ tag }: { tag: Tag }) {
  return (
    <g>
      <rect
        x={tag.centerX - tag.width / 2}
        y={(LABEL_ROW - TAG_HEIGHT) / 2}
        width={tag.width}
        height={TAG_HEIGHT}
        rx={TAG_HEIGHT / 2}
        className={styles.tag}
      />
      <text
        x={tag.centerX}
        y={LABEL_ROW / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        className={styles.tagText}
      >
        {tag.text}
      </text>
    </g>
  );
}

function liveExtremes(series: ChartSeries, baseline: number) {
  if (series.kind === "candles") {
    const candle = series.history.points.at(-1);

    return candle ? [candle.high, candle.low] : [baseline];
  }

  const price = series.history.points.at(-1)?.price ?? baseline;

  return [price, series.history.liveRange.low, series.history.liveRange.high];
}

function priceAxis(range: Range, plotHeight: number) {
  const ticks = niceTicks(range, Math.max(2, Math.round(plotHeight / PRICE_LABEL_SPACING)), CENT);
  const format = ticks.step >= 1 ? WHOLE_DOLLARS : CENTS;
  const marks = ticks.values.map((value) => ({ value, label: format.format(value) }));
  const longest = Math.max(0, ...marks.map((mark) => mark.label.length));

  return { marks, width: longest * LABEL_CHARACTER_WIDTH + PRICE_LABEL_GAP };
}

function fitsWithin(mark: Mark, position: number, width: number) {
  const halfWidth = (mark.label.length * LABEL_CHARACTER_WIDTH) / 2;

  return position - halfWidth >= 0 && position + halfWidth <= width;
}

function spacedMarks(marks: readonly Mark[], at: (value: number) => number, width: number) {
  const kept: Mark[] = [];

  for (const mark of marks.filter((candidate) => fitsWithin(candidate, at(candidate.at), width))) {
    const previous = kept.at(-1);

    if (previous === undefined || at(mark.at) - at(previous.at) >= MIN_LABEL_SPACING) {
      kept.push(mark);
    }
  }

  return kept;
}

export function PriceChart({
  label,
  summary,
  describePoint,
  timeTag,
  pointBox,
  series,
  baseline,
  showBaseline,
  direction,
  timeLabels,
  priceLabels,
  selection,
  onSelectionChange,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const fillId = useId();
  const summaryId = useId();
  const [spoken, setSpoken] = useState<string | null>(null);
  const { width, height } = useElementSize(containerRef);
  const shownIndex = selection.hovered ?? selection.pinned;

  const clearPin = useEffectEvent((event: globalThis.PointerEvent) => {
    if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
      onSelectionChange(NO_SELECTION);
    }
  });

  useEffect(() => {
    if (selection.pinned === null) {
      return;
    }

    document.addEventListener("pointerdown", clearPin);

    return () => document.removeEventListener("pointerdown", clearPin);
  }, [selection.pinned]);

  const history = series.history;
  const axis = timeAxis(history, series.kind === "candles" ? "slots" : "points");
  const lastIndex = history.points.length - 1;
  const settled =
    series.kind === "candles"
      ? series.history.points.slice(0, -1).flatMap((candle) => [candle.high, candle.low])
      : history.points.slice(0, -1).map((point) => point.price);
  const live = liveExtremes(series, baseline);
  const yRange: Range = priceRange(showBaseline ? [...settled, baseline] : settled, live);
  const top = EDGE + LABEL_ROW;
  const bottom = Math.max(top, height - EDGE - (timeLabels ? LABEL_ROW : 0));
  const prices = priceLabels ? priceAxis(yRange, bottom - top) : NO_PRICE_AXIS;
  const plot = { start: prices.width, end: Math.max(prices.width, width), top, bottom };
  const x = linearScale(axis.domain, [plot.start, plot.end]);
  const y = linearScale(yRange, [plot.bottom, plot.top]);
  const linePoints = history.points.map(
    (point, index) => [x.at(axis.position(index)), y.at(point.price)] as const,
  );
  const centers = linePoints.map(([center]) => center);
  const slot = Math.abs((centers[1] ?? plot.end) - (centers[0] ?? plot.start));
  const line = pathThrough(linePoints);
  const lastPoint = linePoints.at(-1) ?? [0, 0];
  const firstPoint = linePoints[0] ?? [0, 0];
  const shownPoint = shownIndex === null ? null : linePoints[shownIndex];
  const labelY = height - LABEL_ROW / 2;
  const hoveredPoint = shownIndex === null ? undefined : history.points[shownIndex];
  const tag =
    !pointBox && hoveredPoint && shownPoint && shownIndex !== null
      ? tagAt(timeTag(shownIndex), shownPoint[0], width)
      : null;
  const box = shownIndex !== null && shownPoint ? pointBox?.render(shownIndex) : undefined;
  const boxSide = shownPoint && shownPoint[0] > (plot.start + plot.end) / 2 ? "start" : "end";
  const boxPosition =
    pointBox?.place === "corner" || !shownPoint
      ? { top: plot.top, left: plot.start }
      : {
          top: plot.top,
          left: boxSide === "end" ? shownPoint[0] + BOX_GAP : undefined,
          right: boxSide === "start" ? width - shownPoint[0] + BOX_GAP : undefined,
        };

  function indexAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();

    return axis.nearest(x.invert(event.clientX - bounds.left));
  }

  function hover(index: number | null) {
    onSelectionChange({ ...selection, hovered: index });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, startX: event.clientX, moved: false };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") {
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
    if (event.pointerType === "mouse") {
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
    if (event.pointerType === "mouse") {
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
      className={`${styles.chart} ${styles[direction]}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
    >
      <input
        type="range"
        className={`${hidden.visuallyHidden} ${styles.range}`}
        min={0}
        max={lastIndex}
        step={1}
        value={shownIndex ?? lastIndex}
        aria-label={label}
        aria-valuetext={spoken ?? describePoint(shownIndex ?? lastIndex)}
        aria-describedby={summaryId}
        onFocus={() => choose(shownIndex ?? lastIndex)}
        onChange={handleRangeChange}
        onBlur={handleRangeBlur}
      />
      <p id={summaryId} className={hidden.visuallyHidden}>
        {summary}
      </p>

      {width > 0 && (
        <svg aria-hidden="true" width={width} height={height} className={styles.svg}>
          {prices.marks.map((mark) => (
            <g key={mark.label}>
              <line
                x1={plot.start}
                x2={plot.end}
                y1={y.at(mark.value)}
                y2={y.at(mark.value)}
                className={styles.grid}
              />
              <text
                x={0}
                y={y.at(mark.value)}
                textAnchor="start"
                dominantBaseline="middle"
                className={styles.label}
              >
                {mark.label}
              </text>
            </g>
          ))}

          {timeLabels &&
            spacedMarks(axis.marks, x.at, width).map((mark) => (
              <text
                key={mark.at}
                x={x.at(mark.at)}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                className={styles.label}
              >
                {mark.label}
              </text>
            ))}

          {showBaseline && (
            <line
              x1={plot.start}
              x2={plot.end}
              y1={y.at(baseline)}
              y2={y.at(baseline)}
              className={styles.baseline}
            />
          )}

          {series.kind === "line" && series.fill && (
            <>
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${line}L${lastPoint[0].toFixed(1)} ${plot.bottom}L${firstPoint[0].toFixed(1)} ${plot.bottom}Z`}
                fill={`url(#${fillId})`}
              />
            </>
          )}

          {shownPoint && (
            <line
              x1={shownPoint[0]}
              x2={shownPoint[0]}
              y1={plot.top - EDGE}
              y2={plot.bottom + EDGE}
              className={styles.cursor}
            />
          )}

          {series.kind === "line" && <path d={line} className={styles.line} />}

          {series.kind === "candles" && (
            <CandleMarks
              candles={series.history.points}
              centers={centers}
              slot={slot}
              y={y}
              look={series.look}
              shownIndex={shownIndex}
            />
          )}

          {series.kind === "line" && shownPoint && (
            <circle
              cx={shownPoint[0]}
              cy={shownPoint[1]}
              r={CURSOR_DOT_RADIUS}
              className={styles.dot}
            />
          )}

          {tag && <HoverTime tag={tag} />}
        </svg>
      )}

      {box && (
        <div className={styles.box} style={boxPosition}>
          {box}
        </div>
      )}
    </div>
  );
}
