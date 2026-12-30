import { screen } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { diamonds, gameWith, spades } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, LONGEST_THINKING_TIME, show, wait } from './testHelpers';

const botsTurn = playingWith({ game: gameWith({ hands: { rusty: [diamonds(8), spades(9)] }, turn: 'rusty' }) });

/** jsdom can't open the menu, so its items count as hidden. The browser tests open it properly. */
const menuItem = (name: string): HTMLElement => screen.getByRole('button', { name, hidden: true });

const status = (): string | null => screen.getByRole('status').textContent;

describe('how to play', () => {
  test('pauses the game until it is closed', async () => {
    const user = show(botsTurn);

    await user.click(menuItem('How to play'));
    await wait(LONGEST_THINKING_TIME * 10);
    expect(status()).toBe('Waiting for Rusty…');

    await user.click(button('Got it'));
    expect(screen.queryByRole('dialog')).toBeNull();

    await wait(LONGEST_THINKING_TIME);
    expect(status()).toBe('Waiting for Cog…');
  });

  test('can be closed from the corner', async () => {
    const user = show(botsTurn);

    await user.click(menuItem('How to play'));
    await user.click(button('Close'));

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('new game', () => {
  test('asks before abandoning the game', async () => {
    const user = show(botsTurn);

    await user.click(menuItem('New game'));

    expect(screen.getByRole('dialog', { name: 'Start a new game?' })).toBeDefined();
  });

  test('carries on if the player changes their mind', async () => {
    const user = show(botsTurn);

    await user.click(menuItem('New game'));
    await user.click(button('Keep playing'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(status()).toBe('Waiting for Rusty…');
  });

  test('returns to the start screen once confirmed', async () => {
    const user = show(botsTurn);

    await user.click(menuItem('New game'));
    await user.click(button('Leave this game'));

    expect(button('Deal the cards')).toBeDefined();
  });
});
