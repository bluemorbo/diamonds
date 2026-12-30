import { describe, expect, test } from 'vitest';
import type { WonGame } from '../../src/engine/game';
import { newGame } from '../../src/engine/game';
import { leftoverHands, sortHand } from '../../src/session/hands';
import { clubs, deepFreeze, diamonds, hearts, run, seeds, spades, tableWith } from '../engine/testHelpers';

describe('sorting a hand', () => {
  test('groups the suits, with Aces first and Kings last', () => {
    const hand = deepFreeze([clubs(2), diamonds(13), spades(10), hearts(5), spades(1), diamonds(9)]);

    expect(sortHand(hand)).toEqual([spades(1), spades(10), hearts(5), clubs(2), diamonds(9), diamonds(13)]);
  });

  test('keeps the suits in the same order as the table, whichever are left', () => {
    expect(sortHand([diamonds(1), clubs(1), hearts(1)])).toEqual([hearts(1), clubs(1), diamonds(1)]);
    expect(sortHand([diamonds(1), hearts(1), spades(1)])).toEqual([spades(1), hearts(1), diamonds(1)]);
  });

  test('never moves cards past each other when one is played', () => {
    seeds(50).forEach((seed) => {
      const hand = sortHand(newGame(seed).value.hands.human);

      hand.forEach((played) => {
        const rest = hand.filter((card) => card !== played);

        expect(sortHand(rest)).toEqual(rest);
      });
    });
  });

  test('does not switch the last Heart and Club after the last Diamond is played', () => {
    const before = sortHand([clubs(4), diamonds(2), hearts(11)]);

    expect(before).toEqual([hearts(11), clubs(4), diamonds(2)]);
    expect(sortHand([clubs(4), hearts(11)])).toEqual([hearts(11), clubs(4)]);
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
