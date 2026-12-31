import { describe, expect, test } from 'vitest';
import { statusLine, statusTone } from '../../src/session/statusLine';
import { diamonds, gameWith, spades, tableWith } from '../engine/testHelpers';

const WITH_HINTS = { hints: true, mistake: null };
const WITHOUT_HINTS = { hints: false, mistake: null };

describe('status line', () => {
  test('asks for the 7 of Diamonds on the first turn', () => {
    const game = gameWith({ hands: { human: [spades(7), diamonds(7)] }, table: tableWith() });

    expect(statusLine(game, WITH_HINTS)).toBe('Play the 7 of Diamonds');
  });

  test('asks for a card when the player has a valid one', () => {
    const game = gameWith({ hands: { human: [spades(2), diamonds(8)] } });

    expect(statusLine(game, WITH_HINTS)).toBe('Play a card');
  });

  test('says to knock when the player has no valid card', () => {
    const game = gameWith({ hands: { human: [spades(2)] } });

    expect(statusLine(game, WITH_HINTS)).toBe('No card to play, so knock');
  });

  test.each([
    ['rusty', 'Waiting for Rusty…'],
    ['cog', 'Waiting for Cog…'],
    ['vector', 'Waiting for Vector…'],
  ] as const)("names %s on that bot's turn", (turn, expected) => {
    expect(statusLine(gameWith({ turn }), WITH_HINTS)).toBe(expected);
  });

  test('waits for a bot that has the first turn', () => {
    const game = gameWith({ hands: { cog: [diamonds(7)] }, table: tableWith(), turn: 'cog' });

    expect(statusLine(game, WITH_HINTS)).toBe('Waiting for Cog…');
  });

  test.each([
    ['human', "That's your last card!"],
    ['cog', "That's Cog's last card!"],
  ] as const)('announces the last card of %s', (winner, expected) => {
    const { hands, table } = gameWith({});

    expect(statusLine({ status: 'won', hands, table, winner }, WITH_HINTS)).toBe(expected);
  });
});

describe('status line without hints', () => {
  const firstTurn = gameWith({ hands: { human: [spades(7), diamonds(7)] }, table: tableWith() });
  const wrongCard = { move: { type: 'play', card: spades(7) }, attempt: 1 } as const;
  const wrongKnock = { move: { type: 'knock' }, attempt: 1 } as const;

  test('says who goes first, but not with which card', () => {
    expect(statusLine(firstTurn, WITHOUT_HINTS)).toBe('You go first');
  });

  test('explains the rule if the first card is wrong', () => {
    expect(statusLine(firstTurn, { hints: false, mistake: wrongCard })).toBe('7 of Diamonds goes first');
  });

  test('says the same whether or not the player has a valid card', () => {
    expect(statusLine(gameWith({ hands: { human: [diamonds(8)] } }), WITHOUT_HINTS)).toBe('Your turn');
    expect(statusLine(gameWith({ hands: { human: [spades(2)] } }), WITHOUT_HINTS)).toBe('Your turn');
  });

  test('explains a mistake', () => {
    const game = gameWith({ hands: { human: [spades(2), diamonds(8)] } });

    expect(statusLine(game, { hints: false, mistake: { ...wrongCard, move: { type: 'play', card: spades(2) } } })).toBe(
      "That card doesn't fit yet",
    );
    expect(statusLine(game, { hints: false, mistake: wrongKnock })).toBe('You have a card to play');
  });
});

describe('the tone of the status line', () => {
  const humansTurn = gameWith({ hands: { human: [spades(2), diamonds(8)] } });
  const mistake = { move: { type: 'knock' }, attempt: 1 } as const;

  test("stands out most when it announces the human's turn", () => {
    expect(statusTone(humansTurn, WITHOUT_HINTS)).toBe('your-turn');
  });

  test('is quieter while waiting for a bot, even if there was a mistake or hints are on', () => {
    expect(statusTone(gameWith({ turn: 'cog' }), WITHOUT_HINTS)).toBe('waiting');
    expect(statusTone(gameWith({ turn: 'cog' }), { hints: true, mistake })).toBe('waiting');
  });

  test('is in between for longer messages', () => {
    const { hands, table } = humansTurn;

    expect(statusTone(humansTurn, WITH_HINTS)).toBe('message');
    expect(statusTone(humansTurn, { hints: false, mistake })).toBe('message');
    expect(statusTone({ status: 'won', hands, table, winner: 'cog' }, WITHOUT_HINTS)).toBe('message');
  });
});
