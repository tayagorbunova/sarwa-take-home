import styles from "./sparkline.module.css";

export type SparklineTone = "gain" | "loss" | "flat";

export type SparklinePoint = {
  time: number;
  value: number;
};

type SparklineProps = {
  points: readonly SparklinePoint[];
  tone: SparklineTone;
};

const VIEW_WIDTH = 100;

const VIEW_HEIGHT = 40;

const VIEW_INSET = 2;

function scale(value: number, low: number, high: number, size: number) {
  const span = high - low;

  if (span === 0) {
    return size / 2;
  }

  return VIEW_INSET + ((value - low) / span) * (size - 2 * VIEW_INSET);
}

function linePoints(points: readonly SparklinePoint[]) {
  const times = points.map((point) => point.time);
  const values = points.map((point) => point.value);
  const first = Math.min(...times);
  const last = Math.max(...times);
  const low = Math.min(...values);
  const high = Math.max(...values);

  return points
    .map((point) => {
      const x = scale(point.time, first, last, VIEW_WIDTH);
      const y = VIEW_HEIGHT - scale(point.value, low, high, VIEW_HEIGHT);

      return `${x},${y}`;
    })
    .join(" ");
}

export function Sparkline({ points, tone }: SparklineProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      preserveAspectRatio="none"
      className={styles.sparkline}
      data-tone={tone}
    >
      {points.length > 1 && <polyline points={linePoints(points)} className={styles.line} />}
    </svg>
  );
}
