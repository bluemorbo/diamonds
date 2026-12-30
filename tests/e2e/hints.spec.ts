import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { validCards } from '../../src/engine/game';
import type { PlayingSession, Session } from '../../src/session/session';
import { newSession } from '../../src/session/session';
import { seeds } from '../engine/testHelpers';
import { act, playThrough } from '../session/testHelpers';
import { heading, openGame, openSavedGame, ROUND_OF_BOTS, scrollableDistance } from './helpers';

const status = (page: Page) => page.getByRole('status');

/** Tries each card, then Knock, until one is allowed. */
const guess = async (page: Page, position = 0): Promise<void> => {
  await page.locator('.rail button').nth(position).click();

  if (/^(Waiting|That's)/.test((await status(page).textContent()) ?? '')) {
    return;
  }

  await guess(page, position + 1);
};

const guessToTheEnd = async (page: Page): Promise<void> => {
  await page.clock.runFor(ROUND_OF_BOTS);

  if (/won/.test((await heading(page).textContent()) ?? '')) {
    return;
  }

  await guess(page);
  await guessToTheEnd(page);
};

test('a whole game can be played without hints', async ({ page }) => {
  test.slow();
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await guessToTheEnd(page);

  await expect(heading(page)).toHaveText(/won/);
});

test('a card that does not fit shakes every time it is tried, and nothing else moves', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(status(page)).toHaveText('Your turn');

  const heightOf = () => page.locator('.rail').evaluate((rail) => rail.getBoundingClientRect().height);
  const before = await heightOf();
  const card = page.locator('.hand button').first();
  const shakes = () =>
    card.evaluate((button) => button.getAnimations({ subtree: true }).filter((shake) => shake instanceof CSSAnimation).length);

  await card.click();
  await expect(status(page)).toHaveText("That card doesn't fit yet");
  expect(await shakes()).toBe(1);
  expect(await heightOf()).toBe(before);
  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

  await expect.poll(shakes).toBe(0);
  await card.click();
  expect(await shakes()).toBe(1);
});

const GOLD = 'rgb(255, 211, 77)';

const isHumansTurn = (session: Session): session is PlayingSession =>
  session.screen === 'playing' && session.game.turn === 'human';

/** Every human turn in a few real games with hints on. */
const humanTurns = seeds(10)
  .flatMap((seed) => playThrough(act(newSession(seed), { type: 'set-hints', hints: true }, { type: 'deal' })))
  .filter((session) => isHumansTurn(session));

/** Opens the first of those turns that fits. The selected card has its own highlight, so nothing is left selected. */
const openTurn = async (page: Page, isWanted: (session: PlayingSession) => boolean): Promise<void> => {
  const turn = humanTurns.find((session) => isWanted(session));

  if (turn === undefined) {
    throw new Error('None of the games have a turn like that');
  }

  await openSavedGame(page, turn);
  await page.getByRole('button', { name: 'Menu' }).focus();
};

const paperOf = (card: Locator): Promise<string> =>
  card.locator('.card').evaluate((element) => getComputedStyle(element).backgroundImage);

test('hints mark the cards that can be played, but not the others or Knock', async ({ page }) => {
  await openTurn(page, ({ game }) => validCards(game).length > 0 && validCards(game).length < game.hands.human.length);

  const valid = page.locator('.hand button:enabled').first();
  const invalid = page.locator('.hand button:disabled').first();

  await expect(valid).toHaveCSS('outline-style', 'solid');
  await expect(valid).toHaveCSS('outline-color', GOLD);
  await expect(valid).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -6)');
  await expect(invalid).toHaveCSS('outline-style', 'none');
  await expect(invalid).toHaveCSS('transform', 'none');
  expect(await paperOf(invalid)).not.toBe(await paperOf(valid));
  await expect(page.getByRole('button', { name: 'Knock' })).toHaveCSS('outline-style', 'none');
});

test('hints mark Knock when there is no card to play', async ({ page }) => {
  await openTurn(page, ({ game }) => validCards(game).length === 0);

  const knock = page.getByRole('button', { name: 'Knock' });
  await expect(knock).toHaveCSS('outline-style', 'solid');
  await expect(knock).toHaveCSS('outline-color', GOLD);
});
