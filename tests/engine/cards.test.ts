import { describe, expect, test } from 'vitest';
import { DECK, RANKS, SUITS } from '../../src/engine/cards';
import { cardName } from './testHelpers';

describe('the deck', () => {
  test('has 52 different cards', () => {
    expect(DECK).toHaveLength(52);
    expect(new Set(DECK.map((card) => cardName(card))).size).toBe(52);
  });

  test('has four suits', () => {
    expect(SUITS.toSorted()).toEqual(['clubs', 'diamonds', 'hearts', 'spades']);
  });

  test('has 13 ranks, from Ace (1) up to King (13)', () => {
    expect(RANKS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  test.each(SUITS)('has every rank of %s', (suit) => {
    const ranks = DECK.filter((card) => card.suit === suit).map((card) => card.rank);

    expect(ranks.toSorted((a, b) => a - b)).toEqual(RANKS);
  });
});
