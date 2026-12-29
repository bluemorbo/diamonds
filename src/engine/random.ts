export type Seed = number;

/** A random value, and the seed to use next time. */
export type Random<T> = Readonly<{ value: T; seed: Seed }>;

const UINT32_RANGE = 2 ** 32;

/** A whole number from 0 up to, but not including, the limit. Uses the Mulberry32 algorithm. */
export const randomInt = (seed: Seed, limit: number): Random<number> => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`The limit must be a whole number above 0, but was ${limit}`);
  }

  const nextSeed = (seed + 0x6d2b79f5) | 0;
  const first = Math.imul(nextSeed ^ (nextSeed >>> 15), nextSeed | 1);
  const second = first ^ (first + Math.imul(first ^ (first >>> 7), first | 61));
  const fraction = ((second ^ (second >>> 14)) >>> 0) / UINT32_RANGE;

  return { value: Math.floor(fraction * limit), seed: nextSeed };
};

/** Picks items at random, one at a time, until none are left. */
export const shuffle = <T>(seed: Seed, items: readonly T[]): Random<readonly T[]> => {
  if (items.length === 0) {
    return { value: [], seed };
  }

  const { value: index, seed: nextSeed } = randomInt(seed, items.length);
  const rest = shuffle(nextSeed, items.toSpliced(index, 1));

  return { value: [...items.slice(index, index + 1), ...rest.value], seed: rest.seed };
};
