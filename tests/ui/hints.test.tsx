import { screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { newSession } from '../../src/session/session';
import { diamonds, gameWith, hearts, spades } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, openSettings, show } from './testHelpers';

const status = (): string | null => screen.getByRole('status').textContent;

const announcement = (): Element | null => screen.getByRole('status').firstElementChild;

const handButtons = (): readonly HTMLElement[] =>
  within(screen.getByRole('list', { name: 'Your hand' })).getAllByRole('button');

/** Holds the 8 of Diamonds, which is valid, and two cards that aren't. */
const canPlay = playingWith({
  hints: false,
  game: gameWith({ hands: { human: [spades(2), hearts(3), diamonds(8)] } }),
});

const stuck = playingWith({ hints: false, game: gameWith({ hands: { human: [spades(2), hearts(3)] } }) });

describe('with hints off', () => {
  test('is how the game starts', () => {
    show(newSession(1));

    expect(screen.getByRole('switch', { name: 'Show hints' })).toHaveProperty('checked', false);
  });

  test.each([
    ['a card can be played', canPlay],
    ['the human has to knock', stuck],
  ])('nothing gives away that %s', (_, session) => {
    show(session);

    [...handButtons(), button('Knock')].forEach((choice) => {
      expect(choice).toHaveProperty('disabled', false);
    });
    expect(status()).toBe('Your turn');
    expect(document.querySelector('.hinting')).toBeNull();
    expect(document.activeElement).toBe(button('2 of Spades'));
    expect(screen.queryByTitle(/^Next|^Play the|can't be played/)).toBeNull();
    expect(button('Knock').title).toBe('End your turn if you have no card to play');
  });

  test('a card that does not fit stays in the hand, and another can be tried', async () => {
    const user = show(canPlay);

    await user.click(button('2 of Spades'));
    expect(status()).toBe("That card doesn't fit yet");
    expect(button('2 of Spades').className).toBe('mistaken');
    expect(document.activeElement).toBe(button('2 of Spades'));

    await user.click(button('3 of Hearts'));
    expect(button('2 of Spades').className).toBe('');
    expect(button('3 of Hearts').className).toBe('mistaken');

    await user.click(button('8 of Diamonds'));
    expect(status()).toBe('Waiting for Rusty…');
    expect(handButtons()).toHaveLength(2);
  });

  test('the same mistake is announced every time it is made', async () => {
    const user = show(canPlay);

    await user.click(button('2 of Spades'));
    const first = announcement();
    await user.click(button('2 of Spades'));

    // Screen readers only speak when something is added, so the same words have to be put there again.
    expect(status()).toBe("That card doesn't fit yet");
    expect(first).not.toBeNull();
    expect(announcement()).not.toBe(first);
  });

  test('a knock is refused when there is a card to play', async () => {
    const user = show(canPlay);

    await user.click(button('Knock'));

    expect(status()).toBe('You have a card to play');
    expect(button('Knock').classList.contains('mistaken')).toBe(true);
  });

  test('a knock ends the turn when there is nothing to play', async () => {
    const user = show(stuck);

    await user.click(button('Knock'));

    expect(status()).toBe('Waiting for Rusty…');
  });

  test('the arrow keys move between every card and Knock', async () => {
    const user = show(canPlay);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('3 of Hearts'));

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(document.activeElement).toBe(button('Knock'));
  });

  test('they can be turned on partway through a turn', async () => {
    const user = show(canPlay);
    await user.click(button('2 of Spades'));

    await openSettings(user);
    await user.click(screen.getByRole('switch', { name: 'Show hints' }));
    await user.click(button('Done'));

    expect(status()).toBe('Play a card');
    expect(button('2 of Spades')).toHaveProperty('disabled', true);
    expect(button('8 of Diamonds')).toHaveProperty('disabled', false);
  });
});

test('with hints on, the choices are only marked on the human\'s turn', async () => {
  const user = show(playingWith());
  expect(document.querySelector('.hinting')).not.toBeNull();

  await user.click(button('8 of Diamonds'));

  expect(document.querySelector('.hinting')).toBeNull();
});
