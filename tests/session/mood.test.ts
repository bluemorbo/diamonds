import { describe, expect, test } from 'vitest';
import type { WonGame } from '../../src/engine/game';
import { moodAtEnd, moodOf } from '../../src/session/mood';
import { diamonds, gameWith } from '../engine/testHelpers';

const KNOCK = { type: 'knock' } as const;

const wonBy = (winner: WonGame['winner']): WonGame => {
  const { hands, table } = gameWith({});

  return { status: 'won', hands, table, winner };
};

describe("a bot's mood", () => {
  test('is normal to begin with', () => {
    expect(moodOf('rusty', gameWith({ turn: 'human' }), null, [])).toBe('normal');
  });

  test('is unhappy after its own knock, but not after playing a card', () => {
    const game = gameWith({ turn: 'human' });

    expect(moodOf('cog', game, KNOCK, [])).toBe('unhappy');
    expect(moodOf('vector', game, { type: 'play', card: diamonds(8) }, [])).toBe('normal');
  });

  test('is normal again once its next turn starts', () => {
    expect(moodOf('cog', gameWith({ turn: 'cog' }), KNOCK, [])).toBe('normal');
  });

  test('is happy when it wins and unhappy when anyone else does', () => {
    expect(moodOf('vector', wonBy('vector'), null, ['vector'])).toBe('happy');
    expect(moodOf('rusty', wonBy('vector'), null, ['vector'])).toBe('unhappy');
    expect(moodOf('rusty', wonBy('human'), null, ['human'])).toBe('unhappy');
  });

  test('stays happy in first place while the others play on, and is normal in second', () => {
    const game = gameWith({ turn: 'human' });

    expect(moodOf('vector', game, null, ['vector', 'cog'])).toBe('happy');
    expect(moodOf('cog', game, null, ['vector', 'cog'])).toBe('normal');
    expect(moodOf('rusty', game, KNOCK, ['vector', 'cog'])).toBe('unhappy');
  });
});

describe('moodAtEnd', () => {
  test('is happy for whoever came first', () => {
    expect(moodAtEnd('human', ['human'])).toBe('happy');
    expect(moodAtEnd('cog', ['cog', 'human'])).toBe('happy');
  });

  test('is normal for a human who played on and finished', () => {
    expect(moodAtEnd('human', ['cog', 'human'])).toBe('normal');
    expect(moodAtEnd('human', ['cog', 'rusty', 'human'])).toBe('normal');
  });

  test('is unhappy for a human who has not finished', () => {
    expect(moodAtEnd('human', ['cog'])).toBe('unhappy');
    expect(moodAtEnd('human', ['cog', 'rusty', 'vector'])).toBe('unhappy');
  });

  test('is unhappy for every bot that did not win', () => {
    expect(moodAtEnd('rusty', ['cog', 'rusty', 'human'])).toBe('unhappy');
    expect(moodAtEnd('vector', ['human'])).toBe('unhappy');
  });
});
