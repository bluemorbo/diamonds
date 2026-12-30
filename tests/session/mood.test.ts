import { describe, expect, test } from 'vitest';
import type { WonGame } from '../../src/engine/game';
import { moodOf } from '../../src/session/mood';
import { gameWith } from '../engine/testHelpers';

const wonBy = (winner: WonGame['winner']): WonGame => {
  const { hands, table } = gameWith({});

  return { status: 'won', hands, table, winner };
};

describe("a bot's mood", () => {
  test('is normal to begin with', () => {
    expect(moodOf('rusty', gameWith({ turn: 'human' }), [])).toBe('normal');
  });

  test('is unhappy after its own knock, but not after anyone else knocks', () => {
    const game = gameWith({ turn: 'human' });

    expect(moodOf('cog', game, ['cog'])).toBe('unhappy');
    expect(moodOf('vector', game, ['cog', 'human'])).toBe('normal');
  });

  test('is normal again once its next turn starts', () => {
    expect(moodOf('cog', gameWith({ turn: 'cog' }), ['cog'])).toBe('normal');
  });

  test('is happy when it wins and unhappy when anyone else does', () => {
    expect(moodOf('vector', wonBy('vector'), [])).toBe('happy');
    expect(moodOf('rusty', wonBy('vector'), [])).toBe('unhappy');
    expect(moodOf('rusty', wonBy('human'), [])).toBe('unhappy');
  });
});
