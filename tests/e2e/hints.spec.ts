import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { validCards } from '../../src/engine/game';
import type { PlayingSession, Session } from '../../src/session/session';
import { newSession } from '../../src/session/session';
import { seeds } from '../engine/testHelpers';
import { cardName } from '../../src/session/wording';
import { act, playThrough } from '../session/testHelpers';
import { heading, HINT_TIME, openGame, openSavedGame, ROUND_OF_BOTS, scrollableDistance, useWideFont } from './helpers';

const status = (page: Page) => page.getByRole('status');

/** Tries each card, then Knock, until one is allowed. */
const guess = async (page: Page, position = 0): Promise<void> => {
  await page.locator('.hand button, .knock-button').nth(position).click();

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
const humanTurns = seeds(40)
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

const OFFER_SCREENS = [
  [320, 568, 'usual'],
  [320, 568, 'wide'],
  [344, 780, 'usual'],
  [344, 780, 'wide'],
  [360, 640, 'wide'],
  [375, 553, 'usual'],
  [375, 553, 'wide'],
  [380, 700, 'wide'],
  [393, 660, 'wide'],
  [568, 320, 'usual'],
  [568, 320, 'wide'],
  [820, 1106, 'usual'],
  [1280, 800, 'usual'],
  [1280, 800, 'wide'],
] as const;

/** Where everything that can be tapped is, apart from the offer itself. */
const tapTargets = (page: Page): Promise<readonly string[]> =>
  page.locator('.hand li, .knock-button, .menu-button, .suit-row').evaluateAll((elements) =>
    elements.map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();

      return [x, y, width, height].map((value) => Math.round(value)).join();
    }),
  );

/** Whether nothing covers the offer, and it doesn't cover the status line. */
const isClear = (offer: Locator): Promise<boolean> =>
  offer.evaluate((button) => {
    const { left, right, top, bottom } = button.getBoundingClientRect();
    const corners = [
      [left + 6, top + 4],
      [right - 6, top + 4],
      [left + 6, bottom - 4],
      [right - 6, bottom - 4],
    ] as const;
    const writing = document.querySelector('.status span')?.getBoundingClientRect();
    const isBesideStatus = writing !== undefined && (writing.right <= left || writing.bottom <= top + 1);

    return isBesideStatus && corners.every(([x, y]) => button.contains(document.elementFromPoint(x, y)));
  });

OFFER_SCREENS.forEach(([width, height, font]) => {
  test(`the offer of a hint fits without moving anything (${width} by ${height}, ${font} font)`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'One of each browser engine is enough');
    const firstTurn = humanTurns.find(({ game }) => game.table.diamonds === null);
    const laterTurn = humanTurns.find(({ game }) => validCards(game).length > 0 && game.table.diamonds !== null);

    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await [firstTurn, laterTurn].reduce(async (previous, turn) => {
      await previous;

      if (turn === undefined) {
        throw new Error('None of the games have a turn like that');
      }

      await openSavedGame(page, { ...turn, hints: false });

      if (font === 'wide') {
        await useWideFont(page);
      }

      const before = await tapTargets(page);
      const isWrong = (label: string | null): boolean =>
        !validCards(turn.game).some((card) => cardName(card) === label);
      const labels = await page.locator('.hand button').evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label')));
      const wrongCard = page.locator('.hand button').nth(labels.findIndex((label) => isWrong(label)));

      await wrongCard.click();
      await wrongCard.click();

      const offer = page.getByRole('button', { name: 'Need a hint?' });
      await expect(offer).toBeVisible();
      expect(await tapTargets(page)).toEqual(before);
      expect(await isClear(offer)).toBe(true);
      expect((await offer.boundingBox())?.height).toBeGreaterThanOrEqual(24);
      expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
    }, Promise.resolve());
  });
});

test('waiting brings an offer of a hint, which marks every card that can be played', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(status(page)).toHaveText('Your turn');

  await page.clock.runFor(20_000);
  await page.getByRole('button', { name: 'Need a hint?' }).click();

  await expect(page.getByRole('button', { name: 'Need a hint?' })).toBeHidden();
  await expect(page.locator('.hand button:enabled').first()).toBeFocused();
  await expect(page.locator('.hand button:disabled').first()).toBeVisible();
});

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
  await expect(knock).toHaveCSS('background-image', /gradient/);
});

test('Knock is only an outline without hints, whether or not there is a card to play', async ({ page }) => {
  const knock = page.getByRole('button', { name: 'Knock' });
  const turns = [true, false].map((canPlay) =>
    humanTurns.find(({ game }) => game.table.diamonds !== null && validCards(game).length > 0 === canPlay),
  );

  await turns.reduce(async (previous, turn) => {
    await previous;

    if (turn === undefined) {
      throw new Error('None of the games have a turn like that');
    }

    await openSavedGame(page, { ...turn, hints: false });
    await expect(knock).toBeEnabled();
    await expect(knock).toHaveCSS('background-image', 'none');
    await expect(knock).toHaveCSS('border-top-color', 'rgb(224, 183, 95)');
  }, Promise.resolve());
});

test('"Your turn" is larger than "Waiting for…", and starts in the same place', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const look = () =>
    page.locator('.status span').evaluate((words) => ({
      size: Number.parseFloat(getComputedStyle(words).fontSize),
      weight: Number(getComputedStyle(words).fontWeight),
      start: words.getBoundingClientRect().left,
    }));

  await expect(status(page)).toHaveText(/^Waiting/);
  const waiting = await look();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(status(page)).toHaveText('Your turn');
  const yourTurn = await look();

  expect(yourTurn.size).toBeGreaterThan(waiting.size);
  expect(yourTurn.weight).toBeGreaterThan(waiting.weight);
  expect(yourTurn.start).toBe(waiting.start);
});

const styleOf = (button: Locator) =>
  button.evaluate((element) => {
    const { color, backgroundColor, boxShadow, fontWeight, textDecorationLine } = getComputedStyle(element);

    return { color, backgroundColor, boxShadow, fontWeight, textDecorationLine };
  });

const startOfWords = (element: Locator) =>
  element.evaluate((words) => words.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(words).paddingLeft));

test('the offer of a hint looks like the other secondary buttons, and lines up with the status line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openGame(page);
  const secondary = await styleOf(page.getByRole('button', { name: 'How to play' }));
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS + HINT_TIME);

  const offer = page.getByRole('button', { name: 'Need a hint?' });
  await expect(offer).toBeVisible();
  expect(await styleOf(offer)).toEqual(secondary);
  expect(await startOfWords(offer)).toBeCloseTo(await startOfWords(page.locator('.status span')), 0);
});

test('Knock stays the same size whether it is waiting, ready or needed', async ({ page }) => {
  const knock = page.getByRole('button', { name: 'Knock' });
  const widthOf = () => knock.evaluate((button) => button.getBoundingClientRect().width);

  await page.setViewportSize({ width: 390, height: 664 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await expect(knock).toBeDisabled();
  const waiting = await widthOf();

  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(knock).toBeEnabled();
  expect(await widthOf()).toBe(waiting);

  await openTurn(page, ({ game }) => validCards(game).length === 0);
  await expect(knock).toHaveCSS('outline-color', GOLD);
  expect(await widthOf()).toBe(waiting);
});
