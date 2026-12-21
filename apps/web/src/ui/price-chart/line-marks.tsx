import { useDirection } from "@base-ui/react/direction-provider";
import { labelWidth, pathThrough, type Scale } from "./chart-scale.ts";
import styles from "./line-marks.module.css";
import type { ChartPoint } from "./price-chart.tsx";

type TimeTagProps = {
  text: string;
  cursorX: number;
  chartWidth: number;
  labelRow: number;
  textScale: number;
};

type LineMarksProps = {
  points: readonly ChartPoint[];
  positions: readonly number[];
  y: Scale;
  shownIndex: number | null;
  timeTag: (index: number) => string;
  chartWidth: number;
  labelRow: number;
  textScale: number;
};

const TAG_HEIGHT = 20;

const TAG_PADDING = 6;

const CURSOR_DOT_RADIUS = 3.5;

function TimeTag({ text, cursorX, chartWidth, labelRow, textScale }: TimeTagProps) {
  const width = labelWidth(text, textScale) + 2 * TAG_PADDING * textScale;
  const height = TAG_HEIGHT * textScale;
  const direction = useDirection();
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
        direction={direction}
        className={styles.tagText}
      >
        {text}
      </text>
    </g>
  );
}

export function LineMarks({
  points,
  positions,
  y,
  shownIndex,
  timeTag,
  chartWidth,
  labelRow,
  textScale,
}: LineMarksProps) {
  const line = pathThrough(
    points.map((point, index) => [positions[index] ?? 0, y.at(point.price)] as const),
  );
  const shownPoint = shownIndex === null ? undefined : points[shownIndex];
  const shownX = shownIndex === null ? undefined : positions[shownIndex];

  return (
    <>
      <path d={line} className={styles.line} />

      {shownPoint && shownX !== undefined && shownIndex !== null && (
        <>
          <circle
            cx={shownX}
            cy={y.at(shownPoint.price)}
            r={CURSOR_DOT_RADIUS}
            className={styles.dot}
          />
          <TimeTag
            text={timeTag(shownIndex)}
            cursorX={shownX}
            chartWidth={chartWidth}
            labelRow={labelRow}
            textScale={textScale}
          />
        </>
      )}
    </>
  );
}
