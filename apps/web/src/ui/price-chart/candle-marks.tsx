import styles from "./candle-marks.module.css";
import type { Scale } from "./chart-scale.ts";
import type { ChartCandle } from "./price-chart.tsx";

type CandleMarksProps = {
  candles: readonly ChartCandle[];
  centers: readonly number[];
  slotWidth: number;
  y: Scale;
};

type CandleMarkProps = {
  candle: ChartCandle;
  center: number;
  bodyWidth: number;
  y: Scale;
};

const MIN_BODY_HEIGHT = 1;

const BODY_SHARE = 0.7;

const MAX_BODY_WIDTH = 28;

function direction(candle: ChartCandle) {
  if (candle.close > candle.open) {
    return "gain";
  }

  return candle.close < candle.open ? "loss" : "flat";
}

function CandleMark({ candle, center, bodyWidth, y }: CandleMarkProps) {
  const top = y.at(Math.max(candle.open, candle.close));
  const bottom = Math.max(top + MIN_BODY_HEIGHT, y.at(Math.min(candle.open, candle.close)));

  return (
    <g className={styles[direction(candle)]}>
      <line
        x1={center}
        x2={center}
        y1={y.at(candle.high)}
        y2={y.at(candle.low)}
        className={styles.wick}
      />
      <rect
        x={center - bodyWidth / 2}
        y={top}
        width={bodyWidth}
        height={bottom - top}
        className={styles.body}
      />
    </g>
  );
}

export function CandleMarks({ candles, centers, slotWidth, y }: CandleMarksProps) {
  const bodyWidth = Math.min(MAX_BODY_WIDTH, Math.max(1, slotWidth * BODY_SHARE));

  return (
    <g>
      {candles.map((candle, index) => (
        <CandleMark
          key={candle.start}
          candle={candle}
          center={centers[index] ?? 0}
          bodyWidth={bodyWidth}
          y={y}
        />
      ))}
    </g>
  );
}
