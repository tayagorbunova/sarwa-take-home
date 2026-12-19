import { useId } from "react";
import type { Direction } from "./format.ts";
import styles from "./sparkline.module.css";

export type SparklineKind = "fade" | "area" | "line";

type SparklineProps = {
  points: readonly number[];
  direction: Direction;
  kind: SparklineKind;
};

const WIDTH = 100;

const HEIGHT = 40;

const MARGIN = 2;

const FADE_END = 0.4;

export function Sparkline({ points, direction, kind }: SparklineProps) {
  const fadeId = useId();

  if (points.length < 2) {
    return null;
  }

  const low = Math.min(...points);
  const high = Math.max(...points);
  const range = high - low || 1;
  const last = points.at(-1) ?? low;

  function y(price: number) {
    return HEIGHT - MARGIN - ((price - low) / range) * (HEIGHT - 2 * MARGIN);
  }

  const line = points
    .map(
      (price, index) =>
        `${((index / (points.length - 1)) * WIDTH).toFixed(2)},${y(price).toFixed(2)}`,
    )
    .join(" ");

  const end = `M${WIDTH} ${y(last).toFixed(2)}h0`;
  const lineStyle = kind === "fade" ? { stroke: `url("#${fadeId}")` } : undefined;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={`${styles.sparkline} ${styles[direction]}`}
    >
      {kind === "fade" && (
        <defs>
          <linearGradient
            id={fadeId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2={WIDTH}
            y1="0"
            y2="0"
          >
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset={FADE_END} stopColor="currentColor" />
          </linearGradient>
        </defs>
      )}
      {kind === "area" && (
        <polygon points={`0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`} className={styles.area} />
      )}
      <polyline
        points={line}
        vectorEffect="non-scaling-stroke"
        className={styles.line}
        style={lineStyle}
      />
      {kind === "fade" && <path d={end} vectorEffect="non-scaling-stroke" className={styles.dot} />}
    </svg>
  );
}
