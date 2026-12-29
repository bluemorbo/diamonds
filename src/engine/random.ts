import { notImplemented } from './notImplemented';

export type Seed = number;

/** A random value, and the seed to use next time. */
export type Random<T> = Readonly<{ value: T; seed: Seed }>;

export const randomInt = (_seed: Seed, _limit: number): Random<number> => notImplemented('randomInt');

export const shuffle = <T>(_seed: Seed, _items: readonly T[]): Random<readonly T[]> => notImplemented('shuffle');
