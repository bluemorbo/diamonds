import { describe, expect, test } from 'vitest';
import { BOTS } from '../../src/engine/bots';
import type { Bot } from '../../src/engine/bots';
import { thinkingTime } from '../../src/session/thinkingTime';
import { seeds } from '../engine/testHelpers';

const manyTimes = (bot: Bot, fasterBots: boolean): readonly number[] =>
  seeds(1000).map((seed) => thinkingTime(bot, fasterBots, seed).value);

const average = (times: readonly number[]): number => times.reduce((total, time) => total + time, 0) / times.length;

describe('thinking time', () => {
  test.each([
    ['rusty', 500],
    ['cog', 1000],
    ['vector', 1500],
  ] as const)('for %s is about %i milliseconds', (bot, usualTime) => {
    const times = manyTimes(bot, false);

    expect(Math.min(...times)).toBeGreaterThanOrEqual(usualTime * 0.75);
    expect(Math.max(...times)).toBeLessThanOrEqual(usualTime * 1.25);
    expect(Math.abs(average(times) - usualTime)).toBeLessThan(usualTime * 0.05);
  });

  test.each(BOTS)('for %s is about half a second with faster bots', (bot) => {
    const times = manyTimes(bot, true);

    expect(Math.min(...times)).toBeGreaterThanOrEqual(375);
    expect(Math.max(...times)).toBeLessThanOrEqual(625);
  });

  test('varies from turn to turn', () => {
    expect(new Set(manyTimes('rusty', false)).size).toBeGreaterThan(100);
  });

  test('is the same for the same seed, and gives a new seed for the next use', () => {
    expect(thinkingTime('cog', false, 5)).toEqual(thinkingTime('cog', false, 5));
    expect(thinkingTime('cog', false, 5).seed).not.toBe(5);
  });
});
