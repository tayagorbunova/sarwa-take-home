import type { Candle } from "@/routes/lab/-mock/mock-candles.ts";
import { changeDirection } from "@/routes/lab/-stock-list/format.ts";
import { cssVariables } from "@/routes/lab/-switcher/css-variables.ts";
import styles from "./candle-marks.module.css";
import type { Scale } from "./chart-scale.ts";

export type CandleLook = {
  bodyShare: number;
  wickWidth: number;
  dimOthers: boolean;
};

type CandleMarksProps = {
  candles: readonly Candle[];
  centers: readonly number[];
  slot: number;
  y: Scale;
  look: CandleLook;
  shownIndex: number | null;
};

type CandleMarkProps = {
  candle: Candle;
  center: number;
  bodyWidth: number;
  y: Scale;
};

const MIN_BODY_HEIGHT = 1;

const MAX_BODY_WIDTH = 28;

function CandleMark({ candle, center, bodyWidth, y }: CandleMarkProps) {
  const direction = changeDirection({ from: candle.open, to: candle.price });
  const top = y.at(Math.max(candle.open, candle.price));
  const bottom = Math.max(top + MIN_BODY_HEIGHT, y.at(Math.min(candle.open, candle.price)));

  return (
    <g className={styles[direction]}>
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

export function CandleMarks({ candles, centers, slot, y, look, shownIndex }: CandleMarksProps) {
  const bodyWidth = Math.min(MAX_BODY_WIDTH, Math.max(1, (slot * look.bodyShare) / 100));
  const dimming = look.dimOthers && shownIndex !== null;

  return (
    <g className={styles.candles} style={cssVariables({ "--wick-width": `${look.wickWidth}px` })}>
      {candles.map((candle, index) => (
        <g key={candle.time} className={dimming && index !== shownIndex ? styles.faded : undefined}>
          <CandleMark candle={candle} center={centers[index] ?? 0} bodyWidth={bodyWidth} y={y} />
        </g>
      ))}
    </g>
  );
}
