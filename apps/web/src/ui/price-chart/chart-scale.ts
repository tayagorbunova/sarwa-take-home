export type Range = readonly [number, number];

export type Scale = {
  at: (value: number) => number;
  invert: (position: number) => number;
};

const RANGE_PADDING = 0.12;

const NICE_MULTIPLES = [
  { multiple: 10, from: Math.sqrt(50) },
  { multiple: 5, from: Math.sqrt(10) },
  { multiple: 2, from: Math.sqrt(2) },
];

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
  const rawStep = (high - low) / Math.max(1, count);

  if (!(rawStep > 0)) {
    return { step: 0, values: [] };
  }

  const power = 10 ** Math.floor(Math.log10(rawStep));
  const multiple = NICE_MULTIPLES.find((nice) => rawStep / power >= nice.from)?.multiple ?? 1;
  const step = Math.max(multiple * power, smallestStep);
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

export function nearestIndex(positions: readonly number[], position: number) {
  let low = 0;
  let high = positions.length - 1;

  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);

    if ((positions[middle] ?? 0) <= position) {
      low = middle;
    } else {
      high = middle;
    }
  }

  const before = positions[low] ?? 0;
  const after = positions[high] ?? before;

  return position - before <= after - position ? low : high;
}
