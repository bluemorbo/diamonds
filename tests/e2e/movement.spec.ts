import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import type { Card } from '../../src/engine/cards';
import { DECK } from '../../src/engine/cards';
import type { PlayingSession } from '../../src/session/session';
import { NO_MOVES } from '../../src/session/session';
import { CARD_TRAVEL_TIME } from '../../src/session/thinkingTime';
import { openGame, openSavedGame, ROUND_OF_BOTS, scrollableDistance, turnOnHints } from './helpers';

/** Every Spade but the King is on the table, and the human can finish the suit. */
const almostCompleteSuit = (): PlayingSession => {
  const human: readonly Card[] = [
    { suit: 'spades', rank: 13 },
    { suit: 'clubs', rank: 2 },
  ];
  const others = DECK.filter(
    ({ suit, rank }) => suit !== 'spades' && !(suit === 'diamonds' && rank === 7) && !(suit === 'clubs' && rank === 2),
  );
  const handFrom = (seat: number): readonly Card[] => others.filter((_, index) => index % 3 === seat);

  return {
    screen: 'playing',
    dialog: null,
    hints: true,
    fasterBots: false,
    sound: true,
    animations: true,
    seed: 1,
    lastMove: { player: 'vector', move: { type: 'play', card: { suit: 'spades', rank: 12 } } },
    latestMoves: NO_MOVES,
    finished: [],
    mistake: null,
    turnHint: 'none',
    game: {
      status: 'playing',
      turn: 'human',
      table: { spades: { low: 1, high: 12 }, hearts: null, clubs: null, diamonds: { low: 7, high: 7 } },
      hands: { human, rusty: handFrom(0), cog: handFrom(1), vector: handFrom(2) },
    },
  };
};

type Centre = Readonly<{ x: number; y: number }>;

const centreOf = async (element: Locator): Promise<Centre> => {
  const box = await element.boundingBox();

  if (box === null) {
    throw new Error('The element is not on the screen');
  }

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const distanceBetween = (a: Centre, b: Centre): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The names of the movements that are happening now. */
const movements = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      if (animation instanceof CSSAnimation) {
        return [animation.animationName];
      }

      return [];
    }),
  );

/** Holds every movement still at its first moment, so that the test can see where it starts from. */
const HOLD_MOVEMENTS = '*, *::before, *::after { animation-play-state: paused !important; }';

test("the human's card slides from where it was in the hand", async ({ page }) => {
  await openGame(page);
  await turnOnHints(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await page.addStyleTag({ content: HOLD_MOVEMENTS });

  const card = page.locator('.hand button:enabled').last();
  const start = await centreOf(card);
  await card.click();

  // Cog's opening card is still being held at its seat, so there are two.
  const arriving = page.locator('.table .arriving');
  await expect(arriving).toHaveCount(2);
  const distances = (await Promise.all([centreOf(arriving.first()), centreOf(arriving.last())])).map((centre) =>
    distanceBetween(centre, start),
  );

  // Pressing the card moves it slightly.
  expect(Math.min(...distances)).toBeLessThan(20);
});

test('a card on its way to the table does not block a click', async ({ page }) => {
  await openGame(page);
  await turnOnHints(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await page.addStyleTag({ content: HOLD_MOVEMENTS });
  await page.locator('.hand button:enabled').last().click();
  // The held card is still over the hand when the human's next turn comes round.
  await page.clock.runFor(ROUND_OF_BOTS);

  const { x, y } = await centreOf(page.locator('.table .arriving').first());
  const isOnTable = await page.evaluate(
    ([across, down]) => document.elementFromPoint(across, down)?.closest('.arriving') !== null,
    [x, y] as const,
  );

  expect(isOnTable).toBe(false);
});

test("a bot's card slides from the bot", async ({ page }) => {
  await openGame(page);
  await page.addStyleTag({ content: HOLD_MOVEMENTS });
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);

  const arriving = page.locator('.table .arriving');
  await expect(arriving).toHaveCount(1);

  const seat = await page.getByRole('group', { name: 'Cog' }).boundingBox();
  const { x, y } = await centreOf(arriving);

  expect(x).toBeGreaterThan(seat?.x ?? Infinity);
  expect(x).toBeLessThan((seat?.x ?? 0) + (seat?.width ?? 0));
  expect(y).toBeGreaterThan(seat?.y ?? Infinity);
  expect(y).toBeLessThan((seat?.y ?? 0) + (seat?.height ?? 0));
});

test('cards already on the table stay still when a game is reopened', async ({ page }) => {
  await openSavedGame(page, almostCompleteSuit());

  await expect(page.getByRole('img', { name: 'Spades: Ace to Queen' })).toBeVisible();
  await expect(page.locator('.table .arriving')).toHaveCount(0);
});

test('a finished pile is there straight away when a game is reopened', async ({ page }) => {
  const session = almostCompleteSuit();
  const { hands, table } = session.game;
  await openSavedGame(page, {
    ...session,
    lastMove: null,
    game: {
      ...session.game,
      table: { ...table, spades: { low: 1, high: 13 } },
      hands: { ...hands, human: [{ suit: 'clubs', rank: 2 }] },
    },
  });

  const pile = page.getByRole('img', { name: 'Spades: complete' }).locator('.pile');
  await expect(pile).toBeVisible();
  await expect(pile).toHaveCSS('animation-name', 'none');
});

test('a finished suit gathers into a pile once its last card lands', async ({ page }) => {
  await openSavedGame(page, almostCompleteSuit());
  await page.getByRole('button', { name: 'King of Spades' }).click();

  const row = page.getByRole('img', { name: 'Spades: complete' });
  const pile = row.locator('.pile');

  expect(await movements(page)).toEqual(expect.arrayContaining(['arrive', 'gather', 'wait-for-cards']));
  await expect(pile).toBeHidden();

  await expect(pile).toBeVisible();
  await expect(row.locator('.card').filter({ visible: true })).toHaveCount(1);
});

test("the human's knock bumps the hand", async ({ page }) => {
  const session = almostCompleteSuit();
  const { hands, table } = session.game;
  const stuck: PlayingSession = {
    ...session,
    game: {
      ...session.game,
      table: { ...table, spades: { low: 1, high: 11 } },
      hands: {
        ...hands,
        human: [
          { suit: 'spades', rank: 13 },
          { suit: 'clubs', rank: 2 },
        ],
        rusty: [...hands.rusty, { suit: 'spades', rank: 12 }],
      },
    },
  };
  await openSavedGame(page, stuck);
  await page.addStyleTag({ content: HOLD_MOVEMENTS });
  await page.getByRole('button', { name: 'Knock' }).click();

  await expect(page.locator('.hand')).toHaveCSS('animation-name', 'knock');
});

test('with reduced motion, cards go straight to their places', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSavedGame(page, almostCompleteSuit());
  await page.getByRole('button', { name: 'King of Spades' }).click();

  const row = page.getByRole('img', { name: 'Spades: complete' });
  await expect(row.locator('.pile')).toBeVisible();
  await expect(row.locator('.card').filter({ visible: true })).toHaveCount(1);
  expect(await movements(page)).toEqual([]);
});

/** The human can win with their last card, the King of Spades. */
const aboutToWin = (): PlayingSession => {
  const session = almostCompleteSuit();
  const { hands } = session.game;

  return {
    ...session,
    game: {
      ...session.game,
      hands: { ...hands, human: [{ suit: 'spades', rank: 13 }], rusty: [...hands.rusty, { suit: 'clubs', rank: 2 }] },
    },
  };
};

test('the winning card lands, and then confetti falls once', async ({ page }) => {
  await openSavedGame(page, aboutToWin());
  await page.getByRole('button', { name: 'King of Spades' }).click();

  expect(await movements(page)).toContain('arrive');
  await page.clock.runFor(1000);

  await expect(page.getByRole('heading', { name: 'You won!' })).toBeFocused();
  expect(await movements(page)).toContain('fall');
  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

  // The confetti never gets in the way of starting another game.
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByRole('list', { name: 'Your hand' })).toBeVisible();
});

test('confetti lasts for about five seconds', async ({ page }) => {
  await openSavedGame(page, aboutToWin());
  await page.getByRole('button', { name: 'King of Spades' }).click();
  await page.clock.runFor(1000);
  await expect(page.getByRole('heading', { name: 'You won!' })).toBeVisible();

  const latestEnd = await page.evaluate(() =>
    Math.max(...document.getAnimations().map((animation) => Number(animation.effect?.getComputedTiming().endTime))),
  );

  expect(latestEnd).toBeGreaterThan(4500);
  expect(latestEnd).toBeLessThanOrEqual(5000);
});

test('nothing moves with the animations switch off', async ({ page }) => {
  await openSavedGame(page, { ...aboutToWin(), animations: false });
  await page.getByRole('button', { name: 'King of Spades' }).click();

  await expect(page.getByRole('img', { name: 'Spades: complete' }).locator('.pile')).toBeVisible();
  expect(await movements(page)).toEqual([]);

  await page.clock.runFor(1000);
  await expect(page.getByRole('heading', { name: 'You won!' })).toBeVisible();
  expect(await movements(page)).toEqual([]);
  await expect(page.getByRole('button', { name: 'New game' })).toHaveCSS('transition-duration', '0s');
});

test("a bot's face changes smoothly when it knocks", async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const vector = page.getByRole('group', { name: 'Vector' });
  const movingParts = (): Promise<number> =>
    vector
      .locator('.face-part')
      .evaluateAll((parts) => parts.filter((part) => part.getAnimations().length > 0).length);

  await expect(vector.locator('.bot-face')).toHaveClass(/normal/);

  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(vector.locator('.bot-face')).toHaveClass(/unhappy/);
  expect(await movingParts()).toBeGreaterThan(0);

  await expect.poll(movingParts).toBe(0);
});

test('the next bot is only marked as thinking once the last card has landed', async ({ page }) => {
  await openSavedGame(page, almostCompleteSuit());
  await page.addStyleTag({ content: HOLD_MOVEMENTS });
  await page.getByRole('button', { name: 'King of Spades' }).click();

  const rusty = page.getByRole('group', { name: 'Rusty' });
  await expect(rusty).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await expect(rusty.locator('.badge')).toHaveCSS('opacity', '0');

  await page.evaluate(() => {
    document.getAnimations().forEach((animation) => {
      animation.finish();
    });
  });
  await expect(rusty).toHaveCSS('outline-color', 'rgb(255, 211, 77)');
  await expect(rusty.locator('.badge')).toHaveCSS('opacity', '1');
});

test('a card takes as long to land as the bots wait for it', async ({ page }) => {
  await openSavedGame(page, almostCompleteSuit());
  await page.addStyleTag({ content: HOLD_MOVEMENTS });
  await page.getByRole('button', { name: 'King of Spades' }).click();

  const landingTimes = await page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      if (animation instanceof CSSAnimation && animation.animationName === 'arrive') {
        return [Number(animation.effect?.getComputedTiming().duration)];
      }

      return [];
    }),
  );

  expect(landingTimes).toEqual([CARD_TRAVEL_TIME]);
});
