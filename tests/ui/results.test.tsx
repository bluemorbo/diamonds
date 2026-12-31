import { screen, within } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { diamonds, gameWith, run, spades, tableWith } from '../engine/testHelpers';
import { act, playingWith } from '../session/testHelpers';
import { button, LAST_CARD_TIME, LONGEST_THINKING_TIME, openSettings, saveSession, show, wait } from './testHelpers';

const leftovers = (player: string): readonly (string | null)[] =>
  within(screen.getByRole('list', { name: player }))
    .getAllByRole('img')
    .map((card) => card.getAttribute('aria-label'));

const finishingPlaces = (): readonly string[] =>
  Array.from(
    screen.getByRole('list', { name: 'Finishing order' }).children,
    (row) => `${row.querySelector('.place')?.textContent} ${row.querySelector('.place-name')?.textContent}`,
  );

const finishingRows = (): readonly (string | null)[] =>
  Array.from(screen.getByRole('list', { name: 'Finishing order' }).children, (row) => row.textContent);

const aboutToWin = playingWith({
  game: gameWith({
    table: tableWith({ spades: run(1, 13), hearts: run(1, 13), clubs: run(1, 13), diamonds: run(1, 7) }),
    hands: {
      human: [diamonds(8)],
      rusty: [diamonds(9), diamonds(12)],
      cog: [diamonds(10)],
      vector: [diamonds(11), diamonds(13)],
    },
  }),
});

const vectorAboutToWin = playingWith({
  game: gameWith({ hands: { human: [spades(3), spades(2)], vector: [diamonds(8)] }, turn: 'vector' }),
});

const humanFace = (): string | null | undefined =>
  document.querySelector('.places .human-face')?.getAttribute('class');

const confetti = (): Element | null => document.querySelector('.confetti');

describe('the last card', () => {
  test("lands on the table before the results of the human's win", async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));

    expect(screen.getByRole('img', { name: 'Diamonds: Ace to 8' })).toBeDefined();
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
  test('congratulate the human and show where everyone finished and what they had left', async () => {
    const user = show(aboutToWin);

    await user.click(button('8 of Diamonds'));
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('You won!');
    expect(screen.getByText(/^You finished on the 8 of Diamonds\./)).toBeDefined();
    expect(finishingPlaces()).toEqual(['1st You', '2nd Cog', '3rd Rusty', '4th Vector']);
    expect(leftovers('Cog')).toEqual(['10 of Diamonds']);
    expect(leftovers('Rusty')).toEqual(['9 of Diamonds', 'Queen of Diamonds']);
    expect(leftovers('Vector')).toEqual(['Jack of Diamonds', 'King of Diamonds']);
    expect(screen.queryByRole('list', { name: 'You' })).toBeNull();
    expect(humanFace()).toBe('human-face happy');
    expect(document.querySelector('.winner .card')).not.toBeNull();
    expect(document.querySelector('.winner svg.human-face')).toBeNull();
  });

  test("name the bot that won, and give nobody else a place yet", async () => {
    show(vectorAboutToWin);

    await wait(LONGEST_THINKING_TIME);
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vector won');
    expect(leftovers('You')).toEqual(['2 of Spades', '3 of Spades']);
    expect(finishingPlaces()).toEqual(['1st Vector', '–Still playing You', '–Still playing Rusty', '–Still playing Cog']);
    expect(humanFace()).toBe('human-face unhappy');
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

describe('playing on', () => {
  const vectorWon = act(
    playingWith({
      game: gameWith({
        table: tableWith({ spades: run(1, 13), hearts: run(1, 13), clubs: run(1, 13), diamonds: run(1, 7) }),
        hands: {
          human: [diamonds(9)],
          rusty: [diamonds(10), diamonds(12)],
          cog: [diamonds(11), diamonds(13)],
          vector: [diamonds(8)],
        },
        turn: 'vector',
      }),
    }),
    { type: 'take-bot-turn', bot: 'vector' },
  );

  test("doesn't give away the bots' cards first, only how many they have left", () => {
    show(vectorWon);

    expect(finishingRows()).toEqual([
      expect.not.stringContaining('left'),
      expect.not.stringContaining('left'),
      expect.stringContaining('2 cards left'),
      expect.stringContaining('2 cards left'),
    ]);
    expect(screen.queryByRole('list', { name: 'Rusty' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Cog' })).toBeNull();
    expect(document.querySelectorAll('.places .card')).toHaveLength(1);
    expect(leftovers('You')).toEqual(['9 of Diamonds']);
    expect(screen.getByText("Here's how many cards everyone else has left.")).toBeDefined();
  });

  test('goes back to the table, with the winner marked as first', async () => {
    const user = show(vectorWon);

    await user.click(button('Play on'));

    const seat = within(screen.getByRole('group', { name: 'Vector' }));
    expect(seat.getByText('1st')).toBeDefined();
    expect(seat.queryByText('0 cards left')).toBeNull();
    expect(screen.getByRole('list', { name: 'Your hand' }).children).toHaveLength(1);
  });

  test('ends with where the human came, without confetti or another chance to play on', async () => {
    const user = show(vectorWon);

    await user.click(button('Play on'));
    await user.click(button('9 of Diamonds'));
    await wait(LAST_CARD_TIME);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('You came second');
    expect(finishingPlaces()).toEqual(['1st Vector', '2nd You', '3rd Rusty', '4th Cog']);
    expect(leftovers('Rusty')).toEqual(['10 of Diamonds', 'Queen of Diamonds']);
    expect(leftovers('Cog')).toEqual(['Jack of Diamonds', 'King of Diamonds']);
    expect(humanFace()).toBe('human-face normal');
    expect(confetti()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Play on' })).toBeNull();
    expect(button('New game')).toBeDefined();
  });

  test('says when the human comes fourth, and shows the cards they had left', () => {
    const session = playingWith({
      finished: ['vector', 'cog'],
      game: gameWith({
        table: tableWith({ spades: run(1, 13), hearts: run(1, 13), clubs: run(1, 13), diamonds: run(1, 7) }),
        hands: { human: [diamonds(9)], rusty: [diamonds(8)], cog: [], vector: [] },
        turn: 'rusty',
      }),
    });
    show(act(session, { type: 'take-bot-turn', bot: 'rusty' }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('You came fourth');
    expect(finishingPlaces()).toEqual(['1st Vector', '2nd Cog', '3rd Rusty', '4th You']);
    expect(humanFace()).toBe('human-face unhappy');
    expect(leftovers('You')).toEqual(['9 of Diamonds']);
  });

  test('is not offered when the human wins', () => {
    show(act(aboutToWin, { type: 'play-card', card: diamonds(8) }));

    expect(screen.queryByRole('button', { name: 'Play on' })).toBeNull();
  });
});
