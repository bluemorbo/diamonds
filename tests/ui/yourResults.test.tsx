import { screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { newSession } from '../../src/session/session';
import { EMPTY_TALLY } from '../../src/session/tally';
import { diamonds, gameWith, spades } from '../engine/testHelpers';
import { act, playingWith } from '../session/testHelpers';
import { button, LAST_CARD_TIME, LONGEST_THINKING_TIME, saveTally, show, wait } from './testHelpers';

const TALLY = { first: 7, second: 5, third: 4, fourth: 0, unfinished: 5 };

const botsTurn = playingWith({ game: gameWith({ hands: { rusty: [diamonds(8), spades(9)] }, turn: 'rusty' }) });

const vectorAboutToWin = playingWith({
  game: gameWith({
    hands: { human: [diamonds(9)], rusty: [diamonds(10)], cog: [diamonds(11)], vector: [diamonds(8)] },
    turn: 'vector',
  }),
});

const vectorWon = act(vectorAboutToWin, { type: 'take-bot-turn', bot: 'vector' });

/** jsdom can't open the menu, so its items count as hidden. */
const menuItem = (): HTMLElement => screen.getByRole('button', { name: 'Your results', hidden: true });

const dialog = () => within(screen.getByRole('dialog'));

const bars = (): readonly (string | null)[] =>
  dialog()
    .getAllByRole('listitem')
    .map((bar) => bar.textContent);

describe('your results', () => {
  test('shows how many games were played and won, and a bar for each place', async () => {
    const user = show(newSession(1), TALLY);

    await user.click(menuItem());

    expect(screen.getByRole('dialog', { name: 'Your results' })).toBeDefined();
    expect(dialog().getByText('Played').nextSibling?.textContent).toBe('21');
    expect(dialog().getByText('Won').nextSibling?.textContent).toBe('7');
    expect(bars()).toEqual(['First 7', 'Second 5', 'Third 4', 'Fourth 0', "Didn't finish 5"]);
  });

  test('explains itself before any games have been counted', async () => {
    const user = show(newSession(1));

    await user.click(menuItem());

    expect(dialog().getByText(/^Finish a game/)).toBeDefined();
    expect(dialog().queryByRole('list')).toBeNull();
    expect(dialog().queryByRole('button', { name: 'Clear results' })).toBeNull();
  });

  test('pauses the game until it is closed', async () => {
    const user = show(botsTurn);

    await user.click(menuItem());
    await wait(LONGEST_THINKING_TIME * 10);
    expect(screen.getByRole('status').textContent).toBe('Waiting for Rusty…');

    await user.click(button('Done'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await wait(LONGEST_THINKING_TIME);
    expect(screen.getByRole('status').textContent).toBe('Waiting for Cog…');
  });

  test('counts a loss straight away, then moves it if the human plays on to the end', async () => {
    const user = show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);
    expect(saveTally).toHaveBeenLastCalledWith({ ...EMPTY_TALLY, unfinished: 1 });

    await wait(LAST_CARD_TIME);
    await user.click(button('Play on'));
    await user.click(button('9 of Diamonds'));
    await wait(LAST_CARD_TIME);
    expect(saveTally).toHaveBeenLastCalledWith({ ...EMPTY_TALLY, second: 1 });

    await user.click(button('Your results'));
    expect(bars()).toEqual(['First 0', 'Second 1', 'Third 0', 'Fourth 0', "Didn't finish 0"]);
  });

  test('does not count a finished game again when the page is reopened', () => {
    show(vectorWon, { ...EMPTY_TALLY, unfinished: 1 });

    expect(saveTally).toHaveBeenLastCalledWith({ ...EMPTY_TALLY, unfinished: 1 });
  });
});

describe('clearing the results', () => {
  test('asks first, and goes back to the chart if the player changes their mind', async () => {
    const user = show(newSession(1), TALLY);

    await user.click(menuItem());
    await user.click(button('Clear results'));

    expect(screen.getByRole('dialog', { name: 'Clear your results?' })).toBeDefined();
    expect(document.activeElement?.textContent).toBe('Clear your results?');
    expect(saveTally).toHaveBeenLastCalledWith(TALLY);

    await user.click(button('Keep them'));

    expect(bars()).toHaveLength(5);
    expect(document.activeElement?.textContent).toBe('Your results');
  });

  test('sets everything back to zero once confirmed', async () => {
    const user = show(newSession(1), TALLY);

    await user.click(menuItem());
    await user.click(button('Clear results'));
    await user.click(button('Clear results'));

    expect(saveTally).toHaveBeenLastCalledWith(EMPTY_TALLY);
    expect(dialog().getByText(/^Finish a game/)).toBeDefined();
    expect(document.activeElement?.textContent).toBe('Your results');
  });
});
