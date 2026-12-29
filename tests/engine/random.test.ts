import { describe, expect, test } from 'vitest';
import { DECK } from '../../src/engine/cards';
import { randomInt, shuffle } from '../../src/engine/random';
import { cardNames, deepFreeze, seeds } from './testHelpers';

describe('randomInt', () => {
  test('gives the same value and next seed for the same seed', () => {
    expect(randomInt(42, 10)).toEqual(randomInt(42, 10));
  });

  test('gives a different seed for the next use', () => {
    expect(randomInt(42, 10).seed).not.toBe(42);
  });

  test('gives whole numbers from 0 up to, but not including, the limit', () => {
    const values = new Set(seeds(500).map((seed) => randomInt(seed, 4).value));

    expect([...values].toSorted((a, b) => a - b)).toEqual([0, 1, 2, 3]);
  });

  test('gives each number about equally often', () => {
    const values = seeds(4000).map((seed) => randomInt(seed, 4).value);

    [0, 1, 2, 3].forEach((number) => {
      const count = values.filter((value) => value === number).length;
      expect(count).toBeGreaterThan(850);
      expect(count).toBeLessThan(1150);
    });
  });

  test.each([0, -1, 1.5, Number.NaN])('throws for a limit of %s, because that is a bug', (limit) => {
    expect(() => randomInt(1, limit)).toThrow(RangeError);
  });
});

describe('shuffle', () => {
  test('keeps every card exactly once', () => {
    expect(cardNames(shuffle(1, DECK).value)).toEqual(cardNames(DECK));
  });

  test('gives the same order and next seed for the same seed', () => {
    expect(shuffle(7, DECK)).toEqual(shuffle(7, DECK));
  });

  test('gives a different order for every one of 100 seeds', () => {
    const orders = new Set(seeds(100).map((seed) => JSON.stringify(shuffle(seed, DECK).value)));

    expect(orders.size).toBe(100);
  });

  test('gives a different seed for the next use', () => {
    expect(shuffle(7, DECK).seed).not.toBe(7);
  });

  test('puts each item in each position about equally often', () => {
    const items = ['a', 'b', 'c', 'd'];
    const shuffled = seeds(4000).map((seed) => shuffle(seed, items).value);

    items.forEach((item) => {
      items.forEach((_, position) => {
        const count = shuffled.filter((order) => order[position] === item).length;
        expect(count).toBeGreaterThan(850);
        expect(count).toBeLessThan(1150);
      });
    });
  });

  test('does not change the original cards', () => {
    const original = deepFreeze([...DECK]);

    shuffle(1, original);

    expect(original).toEqual(DECK);
  });

  test('handles an empty list', () => {
    expect(shuffle(1, []).value).toEqual([]);
  });
});
