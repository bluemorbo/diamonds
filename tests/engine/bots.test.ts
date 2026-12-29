import { describe, expect, test } from 'vitest';
import type { Bot, BotView, Move } from '../../src/engine/bots';
import { BOTS, chooseMove, vectorScore, viewFor } from '../../src/engine/bots';
import type { Card } from '../../src/engine/cards';
import type { Table } from '../../src/engine/game';
import { cardName, clubs, deepFreeze, diamonds, gameWith, hearts, run, seeds, spades, tableWith } from './testHelpers';

const view = (hand: readonly Card[], table: Table): BotView =>
  deepFreeze({ hand, table, cardCounts: { human: 5, rusty: 5, cog: 5, vector: 5 } });

const moveName = (move: Move): string => {
  if (move.type === 'knock') {
    return 'knock';
  }

  return cardName(move.card);
};

/** How often a bot makes each move from the same position, over many seeds. */
const countMoves = (bot: Bot, position: BotView, games = 300): Readonly<Record<string, number>> =>
  seeds(games)
    .map((seed) => chooseMove(bot, position, seed).value)
    .map((move) => moveName(move))
    .reduce<Readonly<Record<string, number>>>(
      (counts, name) => ({ ...counts, [name]: (counts[name] ?? 0) + 1 }),
      {},
    );

const movesMade = (bot: Bot, position: BotView): readonly string[] => Object.keys(countMoves(bot, position)).toSorted();

describe('what a bot can see', () => {
  test("is its own hand, the table and card counts, but never another player's cards", () => {
    const game = gameWith({
      hands: { human: [spades(2), spades(3)], rusty: [hearts(2)], cog: [clubs(4), clubs(5), clubs(6)] },
      turn: 'cog',
    });

    expect(viewFor(game, 'cog')).toStrictEqual({
      hand: [clubs(4), clubs(5), clubs(6)],
      table: game.table,
      cardCounts: { human: 2, rusty: 1, cog: 3, vector: 1 },
    });
  });
});

describe.each(BOTS)('%s', (bot) => {
  test('knocks when it has no valid card', () => {
    expect(movesMade(bot, view([spades(2)], tableWith({ diamonds: run(7, 7) })))).toEqual(['knock']);
  });

  test('opens with the 7 of Diamonds', () => {
    const position = view([spades(7), spades(8), diamonds(7)], tableWith());

    expect(movesMade(bot, position)).toEqual(['7 of diamonds']);
  });

  test('plays its only valid card', () => {
    const position = view([spades(2), diamonds(8), hearts(12)], tableWith({ diamonds: run(7, 7) }));

    expect(movesMade(bot, position)).toEqual(['8 of diamonds']);
  });

  test('makes the same move for the same seed', () => {
    const position = view([diamonds(6), diamonds(8), spades(7)], tableWith({ diamonds: run(7, 7) }));

    expect(chooseMove(bot, position, 9)).toEqual(chooseMove(bot, position, 9));
  });

  test('gives a different seed for the next use when it chooses at random', () => {
    const position = view([diamonds(13), spades(13)], tableWith({ diamonds: run(7, 12), spades: run(7, 12) }));

    expect(chooseMove(bot, position, 9).seed).not.toBe(9);
  });

  test('breaks ties at random, choosing each card about equally often', () => {
    const table = tableWith({ diamonds: run(7, 12), spades: run(7, 12), hearts: run(7, 12) });
    const counts = countMoves(bot, view([diamonds(13), spades(13), hearts(13)], table), 3000);

    ['13 of diamonds', '13 of spades', '13 of hearts'].forEach((name) => {
      expect(counts[name]).toBeGreaterThan(850);
      expect(counts[name]).toBeLessThan(1150);
    });
  });
});

describe('Rusty', () => {
  test('plays any valid card, however bad, but never an invalid one', () => {
    const position = view(
      [spades(8), spades(9), spades(10), diamonds(8), hearts(7), clubs(2)],
      tableWith({ diamonds: run(7, 7), spades: run(7, 7) }),
    );

    expect(movesMade('rusty', position)).toEqual(['7 of hearts', '8 of diamonds', '8 of spades']);
  });
});

describe('Cog', () => {
  const sevensDown = tableWith({ diamonds: run(7, 7), spades: run(7, 7), hearts: run(7, 7) });

  test('plays the card with the most of its own cards further along the run', () => {
    const position = view([hearts(8), hearts(9), spades(8), spades(10), spades(12)], sevensDown);

    expect(movesMade('cog', position)).toEqual(['8 of spades']);
  });

  test('counts down to the Ace for cards below 7', () => {
    const position = view([hearts(8), hearts(9), spades(6), spades(3), spades(1)], sevensDown);

    expect(movesMade('cog', position)).toEqual(['6 of spades']);
  });

  test('ignores its cards on the other side of the 7', () => {
    const position = view([spades(6), spades(9), spades(10), hearts(8), hearts(13)], sevensDown);

    expect(movesMade('cog', position)).toEqual(['8 of hearts']);
  });

  test('counts in both directions for a 7', () => {
    const position = view([clubs(7), clubs(2), clubs(12), hearts(8), hearts(9)], sevensDown);

    expect(movesMade('cog', position)).toEqual(['7 of clubs']);
  });

  test('does not care how near its cards are, so equal counts are a tie', () => {
    const position = view([spades(8), spades(9), hearts(8), hearts(13)], sevensDown);

    expect(movesMade('cog', position)).toEqual(['8 of hearts', '8 of spades']);
  });
});

describe('Vector', () => {
  test('scores the worked example from decision 0001 as 1/2', () => {
    expect(vectorScore([spades(10), spades(12)], spades(10))).toBeCloseTo(0.5);
  });

  test('scores a King or an Ace as 0, because nothing comes after it', () => {
    expect(vectorScore([spades(13)], spades(13))).toBeCloseTo(0);
    expect(vectorScore([spades(1)], spades(1))).toBeCloseTo(0);
  });

  test('scores down to the Ace for cards below 7', () => {
    // Holds the 2: -1/4 (3) + 1 (2) - 1/4 (Ace)
    expect(vectorScore([spades(4), spades(2)], spades(4))).toBeCloseTo(0.5);
  });

  test('scores both directions for a 7', () => {
    // Holds the 6 and the 8: +2. Opponents hold the other ten: -10/4.
    expect(vectorScore([spades(7), spades(6), spades(8)], spades(7))).toBeCloseTo(-0.5);
  });

  test('only counts its own cards in the same suit', () => {
    expect(vectorScore([spades(12), hearts(13)], spades(12))).toBeCloseTo(-0.25);
  });

  test('does not care how near its cards are', () => {
    const position = view(
      [spades(8), spades(9), hearts(8), hearts(13)],
      tableWith({ diamonds: run(7, 7), spades: run(7, 7), hearts: run(7, 7) }),
    );

    expect(movesMade('vector', position)).toEqual(['8 of hearts', '8 of spades']);
  });

  test('prefers a card that helps nobody over one that only helps opponents', () => {
    const position = view([spades(8), hearts(13)], tableWith({ spades: run(7, 7), hearts: run(7, 12) }));

    expect(movesMade('vector', position)).toEqual(['13 of hearts']);
  });

  test('helps opponents less when Cog sees a tie', () => {
    const position = view(
      [spades(8), spades(9), hearts(2), hearts(1)],
      tableWith({ spades: run(7, 7), hearts: run(3, 7) }),
    );

    expect(movesMade('cog', position)).toEqual(['2 of hearts', '8 of spades']);
    expect(movesMade('vector', position)).toEqual(['2 of hearts']);
  });

  test('puts helping itself first when the cost of helping opponents is small', () => {
    const position = view(
      [spades(8), spades(11), spades(12), hearts(2), hearts(1)],
      tableWith({ spades: run(7, 7), hearts: run(3, 7) }),
    );

    expect(movesMade('vector', position)).toEqual(['8 of spades']);
  });

  test('holds back a 7 that Cog would play, when it opens up too much for opponents', () => {
    const position = view([clubs(7), clubs(2), clubs(12), hearts(2), hearts(1)], tableWith({ hearts: run(3, 7) }));

    expect(movesMade('cog', position)).toEqual(['7 of clubs']);
    expect(movesMade('vector', position)).toEqual(['2 of hearts']);
  });
});
