import { screen } from '@testing-library/preact';
import { describe, expect, test, vi } from 'vitest';
import type { PlayingSession } from '../../src/session/session';
import { newSession } from '../../src/session/session';
import { diamonds, gameWith, spades } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, LONGEST_THINKING_TIME, restart, saveSession, show, wait } from './testHelpers';

const botsTurn = playingWith({ game: gameWith({ hands: { rusty: [diamonds(8), spades(9)] }, turn: 'rusty' }) });

describe('saving', () => {
  test('happens after every turn', async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);

    expect(saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({ lastMove: { player: 'rusty', move: { type: 'play', card: diamonds(8) } } }),
    );
  });

  test('happens when a setting changes', async () => {
    const user = show(newSession(1));

    await user.click(screen.getByRole('switch', { name: 'Faster bots' }));

    expect(saveSession).toHaveBeenLastCalledWith(expect.objectContaining({ fasterBots: true }));
  });
});

describe('a crash', () => {
  // This only fails when Rusty tries to play, which happens on a timer rather than while drawing the screen.
  const brokenHand = Object.defineProperty([diamonds(8), spades(9)], 'some', {
    value: () => {
      throw new Error('This hand is broken');
    },
  });
  const broken: PlayingSession = { ...botsTurn, game: { ...botsTurn.game, hands: { ...botsTurn.game.hands, rusty: brokenHand } } };

  test('shows a message and offers a new game', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = show(broken);

    await wait(LONGEST_THINKING_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Something went wrong');
    expect(consoleError).toHaveBeenCalled();

    await user.click(button('Start a new game'));

    expect(restart).toHaveBeenCalledTimes(1);
  });
});
