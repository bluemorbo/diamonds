import { act, screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import type { PlayingSession } from '../../src/session/session';
import { NO_MOVES } from '../../src/session/session';
import { clubs, diamonds, gameWith, hearts, run, spades, tableWith } from '../engine/testHelpers';
import { playingWith } from '../session/testHelpers';
import { button, LONGEST_THINKING_TIME, openSettings, playKnock, show, wait } from './testHelpers';

const status = (): string | null => screen.getByRole('status').textContent;

const handNames = (): readonly (string | null)[] =>
  within(screen.getByRole('list', { name: 'Your hand' }))
    .getAllByRole('button')
    .map((card) => card.getAttribute('aria-label'));

const soundSwitch = (): HTMLElement => screen.getByRole('switch', { name: 'Sound' });

const seat = (name: string): HTMLElement => screen.getByRole('group', { name });

const humanTurn = playingWith({
  game: gameWith({
    hands: { human: [clubs(2), diamonds(8), hearts(7), spades(3), diamonds(6)], rusty: [spades(9), spades(10)] },
  }),
});

const stuck = playingWith({ game: gameWith({ hands: { human: [spades(2), spades(3)] } }) });

/** Rusty plays the 8 of Diamonds, then nobody else can go. */
const botsTurn: PlayingSession = playingWith({
  game: gameWith({ hands: { human: [spades(2), hearts(7)], rusty: [diamonds(8), spades(9)] }, turn: 'rusty' }),
});

describe('the table', () => {
  test('describes each suit', () => {
    show(
      playingWith({
        game: gameWith({
          hands: { human: [spades(2)] },
          table: tableWith({ diamonds: run(5, 9), spades: run(7, 7), hearts: run(1, 13) }),
        }),
      }),
    );

    ['Spades: 7', 'Hearts: complete', 'Diamonds: 5 to 9', 'Clubs: not started'].forEach((name) => {
      expect(screen.getByRole('img', { name })).toBeDefined();
    });
  });

  test('puts the suits in alternating colours, like the hand', () => {
    show(humanTurn);

    const table = screen.getByRole('region', { name: 'Table' });
    const rows = within(table).getAllByRole('img');

    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Spades: not started',
      'Hearts: not started',
      'Clubs: not started',
      'Diamonds: 7',
    ]);
  });

  test('has tooltips', () => {
    show(humanTurn);

    ['Next: 6 or 8 of Diamonds', 'Rusty has 2 cards left', 'Play the 8 of Diamonds', 'Menu'].forEach((tip) => {
      expect(screen.getByTitle(tip)).toBeDefined();
    });
  });

  test('stacks a completed suit into a pile with the King on top', () => {
    show(playingWith({ game: gameWith({ table: tableWith({ diamonds: run(1, 13) }) }) }));

    expect(screen.getByRole('img', { name: 'Diamonds: complete' }).textContent).toBe('K');
  });

  test('shows how many cards each bot has left', () => {
    show(humanTurn);

    expect(within(seat('Rusty')).getByText('2 cards left')).toBeDefined();
    expect(within(seat('Cog')).getByText('1 card left')).toBeDefined();
  });

  test('names the area with the hand after the cards, because it is there on every turn', () => {
    show(botsTurn);

    const area = screen.getByRole('region', { name: 'Your cards' });

    expect(within(area).getByRole('list', { name: 'Your hand' })).toBeDefined();
  });
});

describe("the human's turn", () => {
  test('shows the hand in order', () => {
    show(humanTurn);

    expect(handNames()).toEqual(['3 of Spades', '7 of Hearts', '2 of Clubs', '6 of Diamonds', '8 of Diamonds']);
  });

  test('only lets valid cards be chosen', () => {
    show(humanTurn);

    expect(button('8 of Diamonds')).toHaveProperty('disabled', false);
    expect(button('2 of Clubs')).toHaveProperty('disabled', true);
    expect(button('Knock')).toHaveProperty('disabled', true);
    expect(status()).toBe('Play a card');
  });

  test('plays a card with a single click', async () => {
    const user = show(humanTurn);

    await user.click(button('8 of Diamonds'));

    expect(screen.getByRole('img', { name: 'Diamonds: 7 to 8' })).toBeDefined();
    expect(handNames()).toHaveLength(4);
    expect(status()).toBe('Waiting for Rusty…');
    expect(screen.getByText('You played the 8 of Diamonds')).toBeDefined();
  });

  test('ignores a second card clicked before the screen has caught up', async () => {
    show(humanTurn);
    const first = button('8 of Diamonds');
    const second = button('6 of Diamonds');

    await act(() => {
      first.click();
      second.click();
    });

    expect(handNames()).toEqual(['3 of Spades', '7 of Hearts', '2 of Clubs', '6 of Diamonds']);
    expect(status()).toBe('Waiting for Rusty…');
  });

  test('knocks when there is nothing to play', async () => {
    const user = show(stuck);

    expect(status()).toBe('No card to play, so knock');

    await user.click(button('Knock'));

    expect(status()).toBe('Waiting for Rusty…');
  });

  test('never times out', async () => {
    show(humanTurn);

    await wait(600_000);

    expect(status()).toBe('Play a card');
  });
});

describe('the keyboard', () => {
  test('starts on the first valid card', () => {
    show(humanTurn);

    expect(document.activeElement).toBe(button('7 of Hearts'));
  });

  test('moves between valid cards with the arrow keys, going round at each end', async () => {
    const user = show(humanTurn);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(button('6 of Diamonds'));

    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(button('7 of Hearts'));

    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(button('8 of Diamonds'));
  });

  test('returns to the cards with an arrow key after going elsewhere', async () => {
    const user = show(humanTurn);

    button('Menu').focus();
    await user.keyboard('{ArrowRight}');

    expect(document.activeElement).toBe(button('7 of Hearts'));
  });

  test('plays the selected card with Enter', async () => {
    const user = show(humanTurn);

    await user.keyboard('{ArrowLeft}{Enter}');

    expect(screen.getByText('You played the 8 of Diamonds')).toBeDefined();
  });

  test('selects Knock when there is nothing to play, and Enter knocks', async () => {
    const user = show(stuck);

    expect(document.activeElement).toBe(button('Knock'));

    await user.keyboard('{Enter}');

    expect(screen.getByText('You knocked')).toBeDefined();
  });

  test("selects a card again when the human's next turn starts", async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);

    expect(document.activeElement).toBe(button('7 of Hearts'));
  });
});

describe("a bot's turn", () => {
  test('marks the bot as thinking, and nobody else', () => {
    show(botsTurn);

    expect(within(seat('Rusty')).getByText('Thinking')).toBeDefined();
    expect(within(seat('Cog')).queryByText('Thinking')).toBeNull();
    expect(status()).toBe('Waiting for Rusty…');
  });

  test('does not let the human play', () => {
    show(botsTurn);

    expect(button('7 of Hearts')).toHaveProperty('disabled', true);
    expect(button('Knock')).toHaveProperty('disabled', true);
  });

  test('ends with a card played after the thinking time', async () => {
    show(botsTurn);

    await wait(300);
    expect(status()).toBe('Waiting for Rusty…');

    await wait(400);
    expect(status()).toBe('Waiting for Cog…');
    expect(screen.getByText('Rusty played the 8 of Diamonds')).toBeDefined();
  });

  test('marks a bot that has just knocked', async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);

    expect(within(seat('Cog')).getByText('Knocked')).toBeDefined();
    expect(within(seat('Rusty')).queryByText('Knocked')).toBeNull();
  });

  test('keeps a knock marked while the other players take their turns', async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);

    expect(status()).toBe('Play a card');
    expect(within(seat('Cog')).getByText('Knocked')).toBeDefined();
    expect(within(seat('Vector')).getByText('Knocked')).toBeDefined();
  });
});

describe('the last card a bot played', () => {
  test('stays on its box while the others take their turns', async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);
    expect(within(seat('Rusty')).getByText('Played the 8 of Diamonds')).toBeDefined();

    await wait(LONGEST_THINKING_TIME);
    await wait(LONGEST_THINKING_TIME);
    expect(status()).toBe('Play a card');
    expect(within(seat('Rusty')).getByText('Played the 8 of Diamonds')).toBeDefined();
    expect(within(seat('Cog')).queryByText(/^Played/)).toBeNull();
  });

  test('goes when its next turn starts', () => {
    show({ ...botsTurn, latestMoves: { ...NO_MOVES, rusty: { type: 'play', card: diamonds(7) } } });

    expect(within(seat('Rusty')).getByText('Thinking')).toBeDefined();
    expect(within(seat('Rusty')).queryByText(/^Played/)).toBeNull();
  });
});

describe('the knocking sound', () => {
  test('plays once for each knock, and not when a card is played', async () => {
    show(botsTurn);

    await wait(LONGEST_THINKING_TIME);
    expect(playKnock).not.toHaveBeenCalled();

    await wait(LONGEST_THINKING_TIME);
    expect(playKnock).toHaveBeenCalledTimes(1);

    await wait(LONGEST_THINKING_TIME);
    expect(playKnock).toHaveBeenCalledTimes(2);
  });

  test('plays when the human knocks', async () => {
    const user = show(stuck);

    await user.click(button('Knock'));

    expect(playKnock).toHaveBeenCalledTimes(1);
  });

  test('can be turned off in the settings, and turning it back on does not repeat old knocks', async () => {
    const user = show(stuck);

    await openSettings(user);
    await user.click(soundSwitch());
    await user.click(button('Done'));
    await user.click(button('Knock'));
    expect(playKnock).not.toHaveBeenCalled();

    await openSettings(user);
    await user.click(soundSwitch());
    expect(playKnock).not.toHaveBeenCalled();
  });
});

test('a new turn does not take the keyboard away from something else on the page', async () => {
  show(botsTurn);
  const menu = button('Menu');
  menu.focus();

  await wait(LONGEST_THINKING_TIME);
  await wait(LONGEST_THINKING_TIME);
  await wait(LONGEST_THINKING_TIME);

  expect(status()).toBe('Play a card');
  expect(document.activeElement).toBe(menu);
});
