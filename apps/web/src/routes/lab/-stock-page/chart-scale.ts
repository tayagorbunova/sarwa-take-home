export type Range = readonly [number, number];

export type Scale = {
  at: (value: number) => number;
  invert: (position: number) => number;
};

const RANGE_PADDING = 0.12;

export function linearScale(domain: Range, range: Range): Scale {
  const [domainStart, domainEnd] = domain;
  const [rangeStart, rangeEnd] = range;
  const domainSpan = domainEnd - domainStart || 1;
  const rangeSpan = rangeEnd - rangeStart || 1;

  return {
    at: (value) => rangeStart + ((value - domainStart) / domainSpan) * rangeSpan,
    invert: (position) => domainStart + ((position - rangeStart) / rangeSpan) * domainSpan,
  };
}

export function priceRange(settled: readonly number[], live: number): Range {
  const prices = settled.length > 0 ? settled : [live];
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const padding = (high - low) * RANGE_PADDING || high * 0.01;
  const stepsAbove = Math.max(0, Math.ceil((live - high - padding) / padding));
  const stepsBelow = Math.max(0, Math.ceil((low - padding - live) / padding));

  return [low - padding * (1 + stepsBelow), high + padding * (1 + stepsAbove)];
}

export function pathThrough(points: readonly (readonly [number, number])[]) {
  return points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}
