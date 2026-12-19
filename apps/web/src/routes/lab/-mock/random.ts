const POINTS_PER_DAY = 288;

const SESSION_VOLATILITY = [
  { untilPoint: 96, weight: 0.3 },
  { untilPoint: 162, weight: 0.5 },
  { untilPoint: 240, weight: 1 },
  { untilPoint: POINTS_PER_DAY, weight: 0.4 },
];

const STEP_VOLATILITY = 0.0012;

export function seededRandom(seed: string) {
  let state = 2_166_136_261;

  for (let index = 0; index < seed.length; index += 1) {
    state = Math.imul(state ^ seed.charCodeAt(index), 2_654_435_761);
  }

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function gaussian(random: () => number) {
  const radius = Math.sqrt(-2 * Math.log(1 - random()));

  return radius * Math.cos(2 * Math.PI * random());
}

function sessionWeight(point: number) {
  return SESSION_VOLATILITY.find((session) => point < session.untilPoint)?.weight ?? 1;
}

export function intradayPoints(symbol: string, previousClose: number, price: number) {
  const random = seededRandom(symbol);
  const walk = [0];
  const variance = [0];

  for (let point = 1; point < POINTS_PER_DAY; point += 1) {
    const weight = sessionWeight(point);
    const step = gaussian(random) * STEP_VOLATILITY * weight * previousClose;
    walk.push((walk.at(-1) ?? 0) + step);
    variance.push((variance.at(-1) ?? 0) + weight ** 2);
  }

  const drift = (walk.at(-1) ?? 0) - (price - previousClose);
  const totalVariance = variance.at(-1) ?? 1;

  return walk.map((offset, point) => {
    const share = (variance[point] ?? 0) / totalVariance;

    return Math.round((previousClose + offset - drift * share) * 100) / 100;
  });
}
