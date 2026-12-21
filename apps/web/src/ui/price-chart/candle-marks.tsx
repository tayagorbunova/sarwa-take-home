import styles from "./candle-marks.module.css";
import type { Scale } from "./chart-scale.ts";
import type { ChartCandle } from "./price-chart.tsx";

export type CandleColouring = "by direction" | "grey";

type CandleMarksProps = {
  candles: readonly ChartCandle[];
  colouring: CandleColouring;
  centers: readonly number[];
  slotWidth: number;
  y: Scale;
};

type CandleMarkProps = {
  candle: ChartCandle;
  colouring: CandleColouring;
  center: number;
  bodyWidth: number;
  y: Scale;
};

const MIN_BODY_HEIGHT = 1;

const BODY_SHARE = 0.7;

const MAX_BODY_WIDTH = 28;

function tone(candle: ChartCandle, colouring: CandleColouring) {
  if (colouring === "grey") {
    return "flat";
  }

  if (candle.close > candle.open) {
    return "gain";
  }

  return candle.close < candle.open ? "loss" : "flat";
}

function CandleMark({ candle, colouring, center, bodyWidth, y }: CandleMarkProps) {
  const top = y.at(Math.max(candle.open, candle.close));
  const bottom = Math.max(top + MIN_BODY_HEIGHT, y.at(Math.min(candle.open, candle.close)));
  const lowEnd = Math.max(bottom, y.at(candle.low));

  return (
    <g className={styles[tone(candle, colouring)]}>
      <path
        d={`M${center} ${y.at(candle.high)}V${top}M${center} ${bottom}V${lowEnd}`}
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

export function CandleMarks({ candles, colouring, centers, slotWidth, y }: CandleMarksProps) {
  const bodyWidth = Math.min(MAX_BODY_WIDTH, Math.max(1, slotWidth * BODY_SHARE));

  return (
    <g>
      {candles.map((candle, index) => (
        <CandleMark
          key={candle.start}
          candle={candle}
          colouring={colouring}
          center={centers[index] ?? 0}
          bodyWidth={bodyWidth}
          y={y}
        />
      ))}
    </g>
  );
}
