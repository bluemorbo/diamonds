import { describe, expect, test } from 'vitest';
import type { WonGame } from '../../src/engine/game';
import { moodOf } from '../../src/session/mood';
import { diamonds, gameWith } from '../engine/testHelpers';

const KNOCK = { type: 'knock' } as const;

const wonBy = (winner: WonGame['winner']): WonGame => {
  const { hands, table } = gameWith({});

  return { status: 'won', hands, table, winner };
};

describe("a bot's mood", () => {
  test('is normal to begin with', () => {
    expect(moodOf('rusty', gameWith({ turn: 'human' }), null)).toBe('normal');
  });

  test('is unhappy after its own knock, but not after playing a card', () => {
    const game = gameWith({ turn: 'human' });

    expect(moodOf('cog', game, KNOCK)).toBe('unhappy');
    expect(moodOf('vector', game, { type: 'play', card: diamonds(8) })).toBe('normal');
  });

  test('is normal again once its next turn starts', () => {
    expect(moodOf('cog', gameWith({ turn: 'cog' }), KNOCK)).toBe('normal');
  });

  test('is happy when it wins and unhappy when anyone else does', () => {
    expect(moodOf('vector', wonBy('vector'), null)).toBe('happy');
    expect(moodOf('rusty', wonBy('vector'), null)).toBe('unhappy');
    expect(moodOf('rusty', wonBy('human'), null)).toBe('unhappy');
  });
});
