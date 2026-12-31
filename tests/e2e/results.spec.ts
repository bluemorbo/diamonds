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
        ...['.bot-face, .human-face', '.place-name', '.card, .card-back'].map((part) => (row.querySelector(part) ?? row).getBoundingClientRect()),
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
  [`${name}, when a bot wins`, isWide, manyLeftovers, 12] as const,
  [`${name}, when the human wins`, isWide, runawayWin, 36] as const,
]).forEach(([name, isWide, session, cardCount]) => {
  test(`places, faces, names and cards never touch on the smallest phone, in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openSavedGame(page, session);

    if (isWide) {
      await useWideFont(page);
    }

    await expect(page.locator('.places .card')).toHaveCount(cardCount);
    expect(await smallestGap(page)).toBeGreaterThan(2);
  });
});

FONTS.flatMap(([name, isWide]) => [
  [`${name}, when a bot wins`, isWide, manyLeftovers, 'Cog won', 12] as const,
  [`${name}, when the human wins`, isWide, runawayWin, 'You won!', 36] as const,
]).forEach(([name, isWide, session, title, cardCount]) => {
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

    await expect(page.locator('.leftover-cards .card')).toHaveCount(cardCount);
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

[...SMALL_SCREENS, [1280, 800] as const].forEach(([width, height]) => {
  test(`the bots' face-down cards are the same size as the human's cards, and line up with them (${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSavedGame(page, vectorWon);

    const card = await page.locator('.leftover-cards .card').boundingBox();
    const backs = page.locator('.places .card-back');
    await expect(backs).toHaveText(['2', '2']);
    const back = await backs.first().boundingBox();

    expect(back?.x).toBeCloseTo(card?.x ?? 0, 0);
    expect(back?.width).toBeCloseTo(card?.width ?? 0, 0);
    expect(back?.height).toBeCloseTo(card?.height ?? 0, 0);
  });
});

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
  test(`"Play on" and "Your results" share the width of "New game" on a small phone (${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSavedGame(page, vectorWon);
    await useWideFont(page);

    const boxOf = async (name: string) => {
      const box = await page.getByRole('button', { name }).boundingBox();

      if (box === null) {
        throw new Error(`"${name}" is not on the screen`);
      }

      return { ...box, right: box.x + box.width, bottom: box.y + box.height };
    };
    const newGame = await boxOf('New game');
    const playOn = await boxOf('Play on');
    const yourResults = await boxOf('Your results');

    expect(playOn.height).toBeCloseTo(44, 0);
    expect(yourResults.height).toBeCloseTo(44, 0);
    expect(playOn.y).toBeGreaterThanOrEqual(newGame.bottom);
    expect(playOn.y).toBeCloseTo(yourResults.y, 0);
    expect(playOn.x).toBeCloseTo(newGame.x, 0);
    expect(yourResults.right).toBeCloseTo(newGame.right, 0);
    expect(playOn.width).toBeCloseTo(yourResults.width, 0);
    expect(yourResults.x - playOn.right).toBeCloseTo(16, 0);
    await expect(page.getByRole('button', { name: 'Play on' })).toHaveCSS('text-align', 'left');
    await expect(page.getByRole('button', { name: 'Your results' })).toHaveCSS('text-align', 'right');
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});

test('"Your results" is in the middle when it is on its own', async ({ page }) => {
  await openSavedGame(page, humanWon);

  const link = page.getByRole('button', { name: 'Your results' });
  const newGame = await page.getByRole('button', { name: 'New game' }).boundingBox();

  await expect(link).toHaveCSS('text-align', 'center');
  expect((await link.boundingBox())?.width).toBeCloseTo(newGame?.width ?? 0, 0);
});

test('the highlights on "Play on" and "Your results" fit evenly around their words', async ({ page }) => {
  await openSavedGame(page, vectorWon);

  const expectSnugHighlight = async (name: string): Promise<void> => {
    const link = page.getByRole('button', { name });
    const label = link.locator('span');
    await link.press('Shift');
    await expect(label).toHaveCSS('outline-style', 'solid');
    await expect(link).toHaveCSS('outline-style', 'none');

    const { before, after } = await label.evaluate((element) => {
      const words = document.createRange();
      words.selectNodeContents(element);
      const text = words.getBoundingClientRect();
      const box = element.getBoundingClientRect();

      return { before: text.left - box.left, after: box.right - text.right };
    });

    expect(before).toBeCloseTo(12, 0);
    expect(after).toBeCloseTo(12, 0);
  };

  await expectSnugHighlight('Play on');
  await expectSnugHighlight('Your results');
});

test('hovering over "Your results" only lights up its words', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no cursor');
  await openSavedGame(page, vectorWon);

  const link = page.getByRole('button', { name: 'Your results' });
  // The far left of the area that can be tapped, away from the words.
  await link.hover({ position: { x: 4, y: 20 } });

  await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(link.locator('span')).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.16)');
});
