import { describe, expect, test } from 'vitest';
import type { WonGame } from '../../src/engine/game';
import { leftoverHands, sortHand } from '../../src/session/hands';
import { clubs, deepFreeze, diamonds, hearts, run, spades, tableWith } from '../engine/testHelpers';

describe('sorting a hand', () => {
  test('groups the suits, with Aces first and Kings last', () => {
    const hand = deepFreeze([clubs(2), diamonds(13), spades(10), hearts(5), spades(1), diamonds(9)]);

    expect(sortHand(hand)).toEqual([spades(1), spades(10), hearts(5), clubs(2), diamonds(9), diamonds(13)]);
  });

  test.each([
    ['no spades', [hearts(1), clubs(1), diamonds(1)]],
    ['no hearts', [spades(1), diamonds(1), clubs(1)]],
    ['no clubs', [hearts(1), spades(1), diamonds(1)]],
    ['no diamonds', [spades(1), hearts(1), clubs(1)]],
  ])('keeps red and black suits alternating with %s', (_, sorted) => {
    expect(sortHand(sorted.toReversed())).toEqual(sorted);
  });

  test('keeps every card when only one colour is left', () => {
    expect(sortHand([diamonds(2), hearts(3), diamonds(1)])).toEqual([hearts(3), diamonds(1), diamonds(2)]);
  });
});

describe('leftover cards', () => {
  const table = tableWith({ diamonds: run(7, 7) });

  test("show the human's own cards first when a bot wins", () => {
    const game: WonGame = {
      status: 'won',
      winner: 'cog',
      table,
      hands: { human: [spades(3), spades(2)], rusty: [hearts(2)], cog: [], vector: [clubs(2)] },
    };

    expect(leftoverHands(game)).toEqual([
      { player: 'human', cards: [spades(2), spades(3)] },
      { player: 'rusty', cards: [hearts(2)] },
      { player: 'vector', cards: [clubs(2)] },
    ]);
  });

  test('show only the bots when the human wins', () => {
    const game: WonGame = {
      status: 'won',
      winner: 'human',
      table,
      hands: { human: [], rusty: [hearts(2)], cog: [spades(2)], vector: [clubs(2)] },
    };

    expect(leftoverHands(game).map(({ player }) => player)).toEqual(['rusty', 'cog', 'vector']);
  });
});
