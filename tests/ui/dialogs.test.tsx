import { screen, within } from '@testing-library/preact';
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

    await user.click(button('Next'));
    await user.click(button('Next'));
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

const rules = (): readonly (string | undefined)[] =>
  within(screen.getByRole('dialog'))
    .getAllByRole('listitem')
    .map((rule) => rule.querySelector('strong')?.textContent);

describe('the panels of how to play', () => {
  const FIRST = ['Start with the 7 of Diamonds.', 'Build each suit out from its 7.'];
  const SECOND = ['If you can play, you must.', 'Nothing to play? Knock.'];
  const THIRD = ['Empty your hand first to win.'];

  test('cover the rules in three steps, forwards and backwards', async () => {
    const user = show(botsTurn);
    await user.click(menuItem('How to play'));

    expect(rules()).toEqual(FIRST);
    expect(screen.getByText('1 of 3')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();

    await user.click(button('Next'));
    expect(rules()).toEqual(SECOND);

    await user.click(button('Next'));
    expect(rules()).toEqual(THIRD);
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();

    await user.click(button('Back'));
    expect(rules()).toEqual(SECOND);
  });

  test('can be read with only the Enter key, and going back to the start keeps the keyboard in place', async () => {
    const user = show(botsTurn);
    await user.click(menuItem('How to play'));

    button('Next').focus();
    await user.keyboard('{Enter}');
    expect(rules()).toEqual(SECOND);

    button('Back').focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(button('Next'));

    await user.keyboard('{Enter}{Enter}{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('open with the title selected', async () => {
    const user = show(botsTurn);
    await user.click(menuItem('How to play'));

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'How to play' }));
  });

  test('start from the beginning each time', async () => {
    const user = show(botsTurn);
    await user.click(menuItem('How to play'));
    await user.click(button('Next'));
    await user.click(button('Close'));
    await user.click(menuItem('How to play'));

    expect(rules()).toEqual(FIRST);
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
