import { describe, expect, test } from 'vitest';
import { statusLine } from '../../src/session/statusLine';
import { diamonds, gameWith, spades, tableWith } from '../engine/testHelpers';

describe('status line', () => {
  test('asks for the 7 of Diamonds on the first turn', () => {
    const game = gameWith({ hands: { human: [spades(7), diamonds(7)] }, table: tableWith() });

    expect(statusLine(game)).toBe('Play the 7 of Diamonds');
  });

  test('asks for a card when the player has a valid one', () => {
    const game = gameWith({ hands: { human: [spades(2), diamonds(8)] } });

    expect(statusLine(game)).toBe('Play a card');
  });

  test('says to knock when the player has no valid card', () => {
    const game = gameWith({ hands: { human: [spades(2)] } });

    expect(statusLine(game)).toBe('No card to play, so knock');
  });

  test.each([
    ['rusty', 'Waiting for Rusty…'],
    ['cog', 'Waiting for Cog…'],
    ['vector', 'Waiting for Vector…'],
  ] as const)("names %s on that bot's turn", (turn, expected) => {
    expect(statusLine(gameWith({ turn }))).toBe(expected);
  });

  test('waits for a bot that has the first turn', () => {
    const game = gameWith({ hands: { cog: [diamonds(7)] }, table: tableWith(), turn: 'cog' });

    expect(statusLine(game)).toBe('Waiting for Cog…');
  });

  test.each([
    ['human', "That's your last card!"],
    ['cog', "That's Cog's last card!"],
  ] as const)('announces the last card of %s', (winner, expected) => {
    const { hands, table } = gameWith({});

    expect(statusLine({ status: 'won', hands, table, winner })).toBe(expected);
  });
});
