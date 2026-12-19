import {
  type ChangeEvent,
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react";
import type { History } from "@/routes/lab/-mock/mock-history.ts";
import type { Direction } from "@/routes/lab/-stock-list/format.ts";
import { linearScale, pathThrough, priceRange, type Range } from "./chart-scale.ts";
import styles from "./price-chart.module.css";
import hidden from "./visually-hidden.module.css";
import { type Mark, timeAxis } from "./time-axis.ts";
import { useElementSize } from "./use-element-size.ts";

export type ChartSelection = {
  hovered: number | null;
  pinned: number | null;
};

export const NO_SELECTION: ChartSelection = { hovered: null, pinned: null };

type PriceChartProps = {
  label: string;
  summary: string;
  describePoint: (index: number) => string;
  history: History;
  baseline: number;
  showBaseline: boolean;
  direction: Direction;
  timeLabels: boolean;
  fill: boolean;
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
  history,
  baseline,
  showBaseline,
  direction,
  timeLabels,
  fill,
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

  const axis = timeAxis(history);
  const settled = history.points.slice(0, -1).map((point) => point.price);
  const livePrice = history.points.at(-1)?.price ?? baseline;
  const yRange: Range = priceRange(showBaseline ? [...settled, baseline] : settled, livePrice);
  const plot = {
    start: 0,
    end: width,
    top: EDGE,
    bottom: Math.max(EDGE, height - EDGE - (timeLabels ? LABEL_ROW : 0)),
  };
  const x = linearScale(axis.domain, [plot.start, plot.end]);
  const y = linearScale(yRange, [plot.bottom, plot.top]);
  const linePoints = history.points.map(
    (point, index) => [x.at(axis.position(index)), y.at(point.price)] as const,
  );
  const line = pathThrough(linePoints);
  const lastPoint = linePoints.at(-1) ?? [0, 0];
  const firstPoint = linePoints[0] ?? [0, 0];
  const lastIndex = history.points.length - 1;
  const shownPoint = shownIndex === null ? null : linePoints[shownIndex];
  const labelY = height - LABEL_ROW / 2;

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

          {fill && (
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

          <path d={line} className={styles.line} />

          {shownPoint && (
            <>
              <line
                x1={shownPoint[0]}
                x2={shownPoint[0]}
                y1={plot.top - EDGE}
                y2={plot.bottom + EDGE}
                className={styles.cursor}
              />
              <circle
                cx={shownPoint[0]}
                cy={shownPoint[1]}
                r={CURSOR_DOT_RADIUS}
                className={styles.dot}
              />
            </>
          )}
        </svg>
      )}
    </div>
  );
}
