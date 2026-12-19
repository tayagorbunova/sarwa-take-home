import { cssVariables, pxToRem } from "@/routes/lab/-switcher/css-variables.ts";
import type { Controls } from "@/routes/lab/-switcher/controls.ts";

const POINTS_PER_INTERVAL = { "5 min": 1, "15 min": 3, "30 min": 6 } as const;

type LineInterval = keyof typeof POINTS_PER_INTERVAL;

const LINE_INTERVALS = ["5 min", "15 min", "30 min"] as const satisfies readonly LineInterval[];

type TrendSize = {
  width: number;
  height: number;
};

export function trendShapeControls(size: TrendSize) {
  return {
    lineInterval: {
      kind: "choice",
      label: "Line points",
      options: LINE_INTERVALS,
      default: "15 min",
    },
    trendWidth: {
      kind: "number",
      label: "Trend width",
      min: 56,
      max: 160,
      step: 8,
      unit: "px",
      default: size.width,
    },
    trendHeight: {
      kind: "number",
      label: "Trend height",
      min: 16,
      max: 56,
      step: 4,
      unit: "px",
      default: size.height,
    },
    lineWidth: {
      kind: "number",
      label: "Line width",
      min: 0.75,
      max: 2.5,
      step: 0.25,
      unit: "px",
      default: 1.25,
    },
  } as const satisfies Controls;
}

type TrendShape = {
  trendWidth: number;
  trendHeight: number;
  lineWidth: number;
};

export function trendShapeStyle(shape: TrendShape) {
  return cssVariables({
    "--trend-width": pxToRem(shape.trendWidth),
    "--trend-height": pxToRem(shape.trendHeight),
    "--line-width": `${shape.lineWidth}px`,
  });
}

export function sampleLine(points: readonly number[], interval: LineInterval) {
  const every = POINTS_PER_INTERVAL[interval];

  return points.filter((_, index) => index % every === 0 || index === points.length - 1);
}
