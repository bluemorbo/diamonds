import { screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { clubs, diamonds, gameWith, hearts, spades } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, LONGEST_THINKING_TIME, show, wait } from './testHelpers';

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

describe('results', () => {
  test('congratulate the human and show what everyone else had left', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('You won!');
    expect(leftovers('Rusty')).toEqual(['2 of Spades', '3 of Hearts']);
    expect(leftovers('Vector')).toEqual(['4 of Clubs']);
    expect(screen.queryByRole('list', { name: 'You' })).toBeNull();
  });

  test("name the bot that won and show the human's own cards", async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vector won');
    expect(leftovers('You')).toEqual(['2 of Spades', '3 of Spades']);
  });

  test('move the keyboard and screen reader to the result', async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);

    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  test('start another game, with a new choice of bot speed', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));
    await user.click(screen.getByRole('switch', { name: 'Faster bots' }));
    await user.click(button('New game'));

    expect(screen.getByRole('list', { name: 'Your hand' }).children).toHaveLength(13);
  });
});
