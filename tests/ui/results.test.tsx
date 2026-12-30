import { screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { clubs, diamonds, gameWith, hearts, spades } from '../engine/testHelpers';
import { act, playingWith } from '../session/testHelpers';
import { button, LAST_CARD_TIME, LONGEST_THINKING_TIME, openSettings, saveSession, show, wait } from './testHelpers';

const leftovers = (player: string): readonly (string | null)[] =>
  within(screen.getByRole('list', { name: player }))
    .getAllByRole('img')
    .map((card) => card.getAttribute('aria-label'));

const aboutToWin = playingWith({
  game: gameWith({ hands: { human: [diamonds(8)], rusty: [hearts(3), spades(2)], vector: [clubs(4)] } }),
});

const vectorAboutToWin = playingWith({
  game: gameWith({ hands: { human: [spades(3), spades(2)], vector: [diamonds(8)] }, turn: 'vector' }),
});

const confetti = (): Element | null => document.querySelector('.confetti');

describe('the last card', () => {
  test("lands on the table before the results of the human's win", async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));

    expect(screen.getByRole('img', { name: 'Diamonds: 7 to 8' })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe("That's your last card!");

    await wait(LAST_CARD_TIME - 1);
    expect(screen.queryByRole('heading', { name: 'You won!' })).toBeNull();

    await wait(1);
    expect(screen.getByRole('heading', { name: 'You won!' })).toBeDefined();
  });

  test("lands on the table before the results of a bot's win, with nothing left for the human to do", async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);

    expect(screen.getByRole('status').textContent).toBe("That's Vector's last card!");
    expect(button('Knock')).toHaveProperty('disabled', true);
    expect(button('2 of Spades')).toHaveProperty('disabled', true);
    expect(screen.queryByText('Thinking')).toBeNull();
  });

  test('is saved as a finished game straight away', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));

    expect(saveSession).toHaveBeenLastCalledWith(expect.objectContaining({ screen: 'results' }));
  });
});

describe('confetti', () => {
  test('falls when the human wins', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));
    expect(confetti()).toBeNull();

    await wait(LAST_CARD_TIME);
    expect(confetti()).not.toBeNull();
  });

  test('does not fall when a bot wins', async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { name: 'Vector won' })).toBeDefined();
    expect(confetti()).toBeNull();
  });

  test('does not fall with animations turned off', async () => {
    const user = show({ ...aboutToWin, animations: false });

    await user.click(button('8 of Diamonds'));
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { name: 'You won!' })).toBeDefined();
    expect(confetti()).toBeNull();
  });

  test('does not fall again when the results are reopened', () => {
    show(act(aboutToWin, { type: 'play-card', card: diamonds(8) }));

    expect(screen.getByRole('heading', { name: 'You won!' })).toBeDefined();
    expect(confetti()).toBeNull();
  });
});

describe('results', () => {
  test('congratulate the human and show what everyone else had left', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('You won!');
    expect(screen.getByText(/^You finished on the 8 of Diamonds\./)).toBeDefined();
    expect(leftovers('Rusty')).toEqual(['2 of Spades', '3 of Hearts']);
    expect(leftovers('Vector')).toEqual(['4 of Clubs']);
    expect(screen.queryByRole('list', { name: 'You' })).toBeNull();
  });

  test("name the bot that won and show the human's own cards", async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vector won');
    expect(leftovers('You')).toEqual(['2 of Spades', '3 of Spades']);
  });

  test('move the keyboard and screen reader to the result', async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);
    await wait(LAST_CARD_TIME);

    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  test('start another game, with a new choice of bot speed', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));
    await wait(LAST_CARD_TIME);
    await openSettings(user);
    await user.click(screen.getByRole('switch', { name: 'Faster bots' }));
    await user.click(button('Done'));
    await user.click(button('New game'));

    expect(screen.getByRole('list', { name: 'Your hand' }).children).toHaveLength(13);
  });
});
