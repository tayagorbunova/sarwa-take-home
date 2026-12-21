import { tickStep } from "d3-array";

export type Range = readonly [number, number];

export type Scale = {
  at: (value: number) => number;
};

const RANGE_PADDING = 0.12;

const CHARACTER_WIDTH = 7;

export function linearScale(domain: Range, range: Range): Scale {
  const [domainStart, domainEnd] = domain;
  const [rangeStart, rangeEnd] = range;
  const domainSpan = domainEnd - domainStart || 1;
  const rangeSpan = rangeEnd - rangeStart || 1;

  return {
    at: (value) => rangeStart + ((value - domainStart) / domainSpan) * rangeSpan,
  };
}

export function priceRange(settled: readonly number[], live: readonly number[]): Range {
  const prices = settled.length > 0 ? settled : live;
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const liveHigh = Math.max(...live);
  const liveLow = Math.min(...live);
  const padding = (high - low) * RANGE_PADDING || high * 0.01;
  const stepsAbove = Math.max(0, Math.ceil((liveHigh - high - padding) / padding));
  const stepsBelow = Math.max(0, Math.ceil((low - padding - liveLow) / padding));

  return [low - padding * (1 + stepsBelow), high + padding * (1 + stepsAbove)];
}

export function niceTicks([low, high]: Range, count: number, smallestStep = 0) {
  if (!(high > low)) {
    return { step: 0, values: [] };
  }

  const step = Math.max(tickStep(low, high, count), smallestStep);
  const first = Math.ceil(low / step);
  const last = Math.floor(high / step);

  return {
    step,
    values: Array.from(
      { length: Math.max(0, last - first + 1) },
      (_, index) => (first + index) * step,
    ),
  };
}

export function pathThrough(points: readonly (readonly [number, number])[]) {
  const drawn = points.length === 1 ? [...points, ...points] : points;

  return drawn
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}

export function labelWidth(text: string, textScale: number) {
  return text.length * CHARACTER_WIDTH * textScale;
}
