import { act, screen } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { diamonds, gameWith, hearts, spades } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, openSettings, show, wait } from './testHelpers';

const HINT_TIME = 10_000;

/** Holds the 8 of Diamonds and the 7 of Hearts, which are valid, and the 2 of Spades, which isn't. */
const canPlay = playingWith({
  hints: false,
  game: gameWith({ hands: { human: [spades(2), hearts(7), diamonds(8)] } }),
});

const stuck = playingWith({ hints: false, game: gameWith({ hands: { human: [spades(2), hearts(3)] } }) });

const offer = (): HTMLElement | null => screen.queryByRole('button', { name: 'Need a hint?' });

const status = (): string | null => screen.getByRole('status').textContent;

const lookAt = async (visibility: DocumentVisibilityState): Promise<void> => {
  Object.defineProperty(document, 'visibilityState', { value: visibility, configurable: true });
  await act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

describe('a hint is offered', () => {
  test.each([
    ['there is a card to play', canPlay],
    ['the only move is to knock', stuck],
  ])('after 10 seconds, when %s', async (_, session) => {
    show(session);

    await wait(HINT_TIME - 1);
    expect(offer()).toBeNull();

    await wait(1);
    expect(offer()).not.toBeNull();
    expect(status()).toBe('Your turn');
  });

  test('straight after the second wrong move', async () => {
    const user = show(canPlay);

    await user.click(button('2 of Spades'));
    expect(offer()).toBeNull();

    await user.click(button('Knock'));
    expect(offer()).not.toBeNull();
  });

  test('without a wrong move starting the wait again', async () => {
    const user = show(canPlay);

    await wait(HINT_TIME - 1000);
    await user.click(button('2 of Spades'));
    await wait(1000);

    expect(offer()).not.toBeNull();
  });

  test('without counting time spent in a dialog', async () => {
    const user = show(canPlay);

    await wait(HINT_TIME - 1000);
    await openSettings(user);
    await wait(HINT_TIME);
    await user.click(button('Done'));
    expect(offer()).toBeNull();

    await wait(1000);
    expect(offer()).not.toBeNull();
  });

  test('without counting time spent in another tab', async () => {
    show(canPlay);

    await wait(HINT_TIME - 1000);
    await lookAt('hidden');
    await wait(HINT_TIME);
    await lookAt('visible');
    expect(offer()).toBeNull();

    await wait(1000);
    expect(offer()).not.toBeNull();
  });

  test('without moving the keyboard, or stopping the arrow keys from skipping it', async () => {
    const user = show(canPlay);
    await wait(HINT_TIME);

    expect(document.activeElement).toBe(button('2 of Spades'));

    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(button('Knock'));

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('2 of Spades'));
  });
});

describe('a hint is not offered', () => {
  test('when hints are always on', async () => {
    show(playingWith());

    await wait(HINT_TIME * 2);

    expect(offer()).toBeNull();
  });

  test("on a bot's turn, even if one was offered just before", async () => {
    const user = show(canPlay);
    await wait(HINT_TIME);

    await user.click(button('8 of Diamonds'));

    expect(offer()).toBeNull();
  });

  test('once hints are turned on', async () => {
    const user = show(canPlay);
    await wait(HINT_TIME);

    await openSettings(user);
    await user.click(screen.getByRole('switch', { name: 'Show hints' }));
    await user.click(button('Done'));

    expect(offer()).toBeNull();
  });
});

describe('accepting a hint', () => {
  test('shows every card that can be played, and selects the first', async () => {
    const user = show(canPlay);
    await wait(HINT_TIME);

    await user.click(button('Need a hint?'));

    expect(offer()).toBeNull();
    expect(status()).toBe('Play a card');
    expect(document.querySelector('.hinting')).not.toBeNull();
    expect(button('7 of Hearts')).toHaveProperty('disabled', false);
    expect(button('8 of Diamonds')).toHaveProperty('disabled', false);
    expect(button('2 of Spades')).toHaveProperty('disabled', true);
    expect(button('Knock')).toHaveProperty('disabled', true);
    expect(document.activeElement).toBe(button('7 of Hearts'));
  });

  test('points to Knock when there is nothing to play', async () => {
    const user = show(stuck);
    await wait(HINT_TIME);

    await user.click(button('Need a hint?'));

    expect(status()).toBe('No card to play, so knock');
    expect(document.activeElement).toBe(button('Knock'));
  });

  test('only lasts until the end of the turn', async () => {
    const user = show(canPlay);
    await wait(HINT_TIME);
    await user.click(button('Need a hint?'));

    await user.click(button('8 of Diamonds'));
    expect(document.querySelector('.hinting')).toBeNull();

    // Long enough for all three bots, but not for another offer.
    await wait(2000);
    await wait(2000);
    await wait(2000);

    expect(status()).toBe('Your turn');
    expect(button('2 of Spades')).toHaveProperty('disabled', false);
    expect(offer()).toBeNull();
  });
});
