import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import type { Card, Rank } from '../../src/engine/cards';
import { DECK } from '../../src/engine/cards';
import type { Run } from '../../src/engine/game';
import type { ResultsSession } from '../../src/session/session';
import { openSavedGame, scrollableDistance, useWideFont } from './helpers';

const PLAYED_RANKS: readonly Rank[] = [6, 7, 8, 9];
const RUN: Run = { low: 6, high: 9 };

const unplayed = DECK.filter(({ rank }) => !PLAYED_RANKS.includes(rank));
const handFrom = (seat: number): readonly Card[] => unplayed.filter((_, index) => index % 3 === seat);

/** The human has just won, with the last few Diamonds still to play. */
const humanWon: ResultsSession = {
  screen: 'results',
  dialog: null,
  hints: false,
  fasterBots: false,
  sound: true,
  animations: true,
  seed: 1,
  finished: ['human'],
  lastMove: { player: 'human', move: { type: 'play', card: { suit: 'diamonds', rank: 8 } } },
  game: {
    status: 'won',
    winner: 'human',
    table: {
      spades: { low: 1, high: 13 },
      hearts: { low: 1, high: 13 },
      clubs: { low: 1, high: 13 },
      diamonds: { low: 1, high: 8 },
    },
    hands: {
      human: [],
      rusty: [
        { suit: 'diamonds', rank: 9 },
        { suit: 'diamonds', rank: 12 },
      ],
      cog: [{ suit: 'diamonds', rank: 10 }],
      vector: [
        { suit: 'diamonds', rank: 11 },
        { suit: 'diamonds', rank: 13 },
      ],
    },
  },
};

const SMALL_SCREENS = [
  [320, 568],
  [568, 320],
] as const;

SMALL_SCREENS.forEach(([width, height]) => {
  test(`the finishing order fits on a small phone (${width} by ${height}), and stays the same after a refresh`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSavedGame(page, humanWon);
    await useWideFont(page);

    const places = page.locator('.places > li');
    await expect(places).toHaveText([/1st.*You/, /2nd.*Cog/, /3rd.*Rusty/, /4th.*Vector/]);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

    await page.reload();
    await expect(places).toHaveText([/1st.*You/, /2nd.*Cog/, /3rd.*Rusty/, /4th.*Vector/]);
  });
});

test('the finishing order lines up with the button below it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openSavedGame(page, humanWon);

  const place = await page.locator('.places > li').first().boundingBox();
  const button = await page.getByRole('button', { name: 'New game' }).boundingBox();

  expect(place?.x).toBeCloseTo(button?.x ?? 0, 0);
  expect(place?.width).toBeCloseTo(button?.width ?? 0, 0);
});

/** Cog wins with everyone else still holding 12 cards, which is far more than in a normal game. */
const manyLeftovers: ResultsSession = {
  screen: 'results',
  dialog: null,
  hints: false,
  fasterBots: false,
  sound: true,
  animations: true,
  seed: 1,
  finished: ['cog'],
  lastMove: { player: 'cog', move: { type: 'play', card: { suit: 'clubs', rank: 9 } } },
  game: {
    status: 'won',
    winner: 'cog',
    table: { spades: RUN, hearts: RUN, clubs: RUN, diamonds: RUN },
    hands: { human: handFrom(0), rusty: handFrom(1), cog: [], vector: handFrom(2) },
  },
};

/** The human wins with every bot still holding 12 cards. */
const runawayWin: ResultsSession = {
  ...manyLeftovers,
  finished: ['human'],
  lastMove: { player: 'human', move: { type: 'play', card: { suit: 'clubs', rank: 9 } } },
  game: {
    ...manyLeftovers.game,
    winner: 'human',
    hands: { human: [], rusty: handFrom(0), cog: handFrom(1), vector: handFrom(2) },
  },
};

/** The space between neighbours in a row, such as a place and a face. Negative if they overlap. */
const smallestGap = (page: Page): Promise<number> =>
  page.locator('.places > li').evaluateAll((rows) => {
    const gaps = rows.slice(1).flatMap((row) => {
      const words = document.createRange();
      // A player without a place has a dash, and hidden words for screen readers that would be measured too.
      words.selectNodeContents(row.querySelector('.place [aria-hidden]') ?? row.querySelector('.place') ?? row);
      const parts = [
        words.getBoundingClientRect(),
        ...['.bot-face, .human-face', '.place-name', '.card'].map((part) => (row.querySelector(part) ?? row).getBoundingClientRect()),
      ];

      return parts.slice(1).map((part, index) => part.left - (parts[index]?.right ?? Infinity));
    });

    return Math.min(...gaps);
  });

const FONTS = [
  ['the usual font', false],
  ['a wide font', true],
] as const;

FONTS.flatMap(([name, isWide]) => [
  [`${name}, when a bot wins`, isWide, manyLeftovers] as const,
  [`${name}, when the human wins`, isWide, runawayWin] as const,
]).forEach(([name, isWide, session]) => {
  test(`places, faces, names and cards never touch on the smallest phone, in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openSavedGame(page, session);

    if (isWide) {
      await useWideFont(page);
    }

    await expect(page.locator('.places .card')).toHaveCount(36);
    expect(await smallestGap(page)).toBeGreaterThan(2);
  });
});

FONTS.flatMap(([name, isWide]) => [
  [`${name}, when a bot wins`, isWide, manyLeftovers, 'Cog won'] as const,
  [`${name}, when the human wins`, isWide, runawayWin, 'You won!'] as const,
]).forEach(([name, isWide, session, title]) => {
  test(`a lot of leftover cards can all be read on the smallest phone, in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openSavedGame(page, session);

    if (isWide) {
      await useWideFont(page);
    }

    await expect(page.getByRole('heading', { name: title })).toBeVisible();

    const hiddenValues = await page.locator('.leftover-cards .card').evaluateAll((cards) =>
      cards
        .filter((card) => {
          const value = card.querySelector('.card-corner span');

          if (value === null) {
            return true;
          }

          const { left, right, top, height } = value.getBoundingClientRect();
          const ends = [left + 1, right - 1].map((x) => document.elementFromPoint(x, top + height / 2));

          return !ends.every((element) => card.contains(element));
        })
        .map((card) => card.parentElement?.getAttribute('aria-label')),
    );

    await expect(page.locator('.leftover-cards .card')).toHaveCount(36);
    expect(hiddenValues).toEqual([]);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});

/** Vector has won. The human is next, and can finish on the 9 of Diamonds. */
const vectorWon: ResultsSession = {
  ...humanWon,
  finished: ['vector'],
  lastMove: { player: 'vector', move: { type: 'play', card: { suit: 'diamonds', rank: 8 } } },
  game: {
    ...humanWon.game,
    winner: 'vector',
    hands: {
      human: [{ suit: 'diamonds', rank: 9 }],
      rusty: [
        { suit: 'diamonds', rank: 10 },
        { suit: 'diamonds', rank: 12 },
      ],
      cog: [
        { suit: 'diamonds', rank: 11 },
        { suit: 'diamonds', rank: 13 },
      ],
      vector: [],
    },
  },
};

test("the human's face is the same size as the bots' and lines up with them", async ({ page }) => {
  await openSavedGame(page, humanWon);

  const human = await page.locator('.places .human-face').boundingBox();
  // Not Cog, whose face tilts when it is unhappy.
  const bot = await page.locator('.places .rusty-face').boundingBox();

  expect(human?.x).toBeCloseTo(bot?.x ?? 0, 0);
  expect(human?.width).toBeCloseTo(bot?.width ?? 0, 0);
  expect(human?.height).toBeCloseTo(bot?.height ?? 0, 0);
});

test('only the big face moves on the results', async ({ page }) => {
  await openSavedGame(page, vectorWon);

  await expect(page.locator('.winner .bot-face')).not.toHaveCSS('animation-name', 'none');
  const smallFaces = page.locator('.places .bot-face');
  await expect(smallFaces).toHaveCount(3);
  expect(await smallFaces.evaluateAll((faces) => faces.map((face) => getComputedStyle(face).animationName))).toEqual([
    'none',
    'none',
    'none',
  ]);
});

test('the human can play on after a bot wins, and come second', async ({ page }) => {
  await openSavedGame(page, vectorWon);
  await page.getByRole('button', { name: 'Play on' }).click();

  await expect(page.getByRole('group', { name: 'Vector' })).toContainText('1st');
  await expect(page.getByRole('status')).toHaveText('Your turn');
  await expect(page.locator('.hand button')).toBeFocused();
  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

  await page.getByRole('button', { name: '9 of Diamonds' }).click();
  await page.clock.runFor(1000);

  await expect(page.getByRole('heading', { name: 'You came second' })).toBeFocused();
  await expect(page.locator('.places > li')).toHaveText([/1st.*Vector/, /2nd.*You/, /3rd.*Rusty/, /4th.*Cog/]);
  await expect(page.locator('.confetti')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play on' })).toHaveCount(0);
});

['Rusty', 'Cog', 'Vector'].forEach((name) => {
  test(`${name}'s box stays the same size once its cards are gone`, async ({ page }) => {
    await openSavedGame(page, vectorWon);
    await page.getByRole('button', { name: 'Play on' }).click();

    const seat = page.getByRole('group', { name });
    const cards = seat.locator('.card-count, .card-fan').filter({ visible: true });
    const before = await seat.boundingBox();
    await cards.evaluateAll((elements) => {
      elements.forEach((element) => {
        element.replaceChildren();
      });
    });

    expect(await seat.boundingBox()).toEqual(before);
    await expect(seat.locator('.card-fan')).toHaveCount(1);
  });
});

SMALL_SCREENS.forEach(([width, height]) => {
  test(`"Play on" is below "New game" and as wide on a small phone (${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSavedGame(page, vectorWon);
    await useWideFont(page);

    const playOn = await page.getByRole('button', { name: 'Play on' }).boundingBox();
    const newGame = await page.getByRole('button', { name: 'New game' }).boundingBox();

    expect(playOn?.height).toBeCloseTo(44, 0);
    expect(playOn?.y).toBeGreaterThanOrEqual((newGame?.y ?? Infinity) + (newGame?.height ?? 0));
    expect(playOn?.x).toBeCloseTo(newGame?.x ?? 0, 0);
    expect(playOn?.width).toBeCloseTo(newGame?.width ?? 0, 0);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});
