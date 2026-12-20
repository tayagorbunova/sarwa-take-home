const UINT32_RANGE = 2 ** 32;

const GOLDEN_RATIO_STEP = 0x9e3779b9;

const FNV_OFFSET_BASIS = 0x811c9dc5;

const FNV_PRIME = 0x01000193;

function fmix32(value: number) {
  let mixed = value ^ (value >>> 16);
  mixed = Math.imul(mixed, 0x85ebca6b);
  mixed ^= mixed >>> 13;
  mixed = Math.imul(mixed, 0xc2b2ae35);
  mixed ^= mixed >>> 16;

  return mixed >>> 0;
}

export function hash(seed: number, salt: number, first: number, second: number) {
  return fmix32(fmix32(fmix32(fmix32(seed) ^ salt) ^ first) ^ second);
}

export function uniform(seed: number, salt: number, first: number, second: number) {
  return hash(seed, salt, first, second) / UINT32_RANGE;
}

export function gaussian(seed: number, salt: number, first: number, second: number) {
  const hashed = hash(seed, salt, first, second);
  const radius = Math.sqrt(-2 * Math.log((hashed + 1) / (UINT32_RANGE + 1)));
  const angle = (2 * Math.PI * fmix32(hashed + GOLDEN_RATIO_STEP)) / UINT32_RANGE;

  return radius * Math.cos(angle);
}

export function textSeed(text: string) {
  let seed = FNV_OFFSET_BASIS;

  for (let index = 0; index < text.length; index += 1) {
    seed = Math.imul(seed ^ text.charCodeAt(index), FNV_PRIME);
  }

  return seed >>> 0;
}
