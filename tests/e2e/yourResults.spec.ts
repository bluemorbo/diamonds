import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import type { Run } from '../../src/engine/game';
import { writeSave } from '../../src/session/save';
import type { PlayingSession } from '../../src/session/session';
import { NO_MOVES } from '../../src/session/session';
import { writeTally } from '../../src/session/tally';
import { openGame, ROUND_OF_BOTS, scrollableDistance, useWideFont } from './helpers';

const FULL: Run = { low: 1, high: 13 };

/** Vector is about to win on the 8 of Diamonds, and then the human could finish on the 9. */
const vectorAboutToWin: PlayingSession = {
  screen: 'playing',
  dialog: null,
  hints: false,
  fasterBots: false,
  sound: true,
  animations: true,
  seed: 1,
  finished: [],
  lastMove: null,
  latestMoves: NO_MOVES,
  mistake: null,
  turnHint: 'none',
  game: {
    status: 'playing',
    turn: 'vector',
    table: { spades: FULL, hearts: FULL, clubs: FULL, diamonds: { low: 1, high: 7 } },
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
      vector: [{ suit: 'diamonds', rank: 8 }],
    },
  },
};

/** Saved once, not before every load like openSavedGame, so that refreshing the page keeps what happened since. */
const openWith = async (page: Page, saves: Readonly<Record<string, string>>): Promise<void> => {
  await openGame(page);
  await page.evaluate((entries) => {
    entries.forEach(([key, text]) => {
      localStorage.setItem(key, text);
    });
  }, Object.entries(saves));
  await page.reload();
};

const openFromMenu = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Your results' }).click();
};

const bars = (page: Page) => page.getByRole('dialog').getByRole('listitem');

test('a loss is counted once, survives a refresh, and moves to second after playing on', async ({ page }) => {
  await openWith(page, { diamonds: writeSave(vectorAboutToWin) });
  await page.clock.runFor(ROUND_OF_BOTS);

  const link = page.getByRole('button', { name: 'Your results' });
  // Opened with the keyboard, because Safari doesn't focus a button that is clicked.
  await link.press('Enter');
  await expect(bars(page)).toHaveText(['First 0', 'Second 0', 'Third 0', 'Fourth 0', "Didn't finish 1"]);
  await page.keyboard.press('Escape');
  await expect(link).toBeFocused();

  await page.reload();
  await link.click();
  await expect(bars(page).last()).toHaveText("Didn't finish 1");
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Play on' }).click();
  await page.getByRole('button', { name: '9 of Diamonds' }).click();
  await page.clock.runFor(1000);
  await page.reload();
  await link.click();
  await expect(bars(page)).toHaveText(['First 0', 'Second 1', 'Third 0', 'Fourth 0', "Didn't finish 0"]);
});

test('the results outlive a damaged game, and stay cleared once cleared', async ({ page }) => {
  await openWith(page, {
    diamonds: 'damaged',
    'diamonds-results': writeTally({ first: 7, second: 5, third: 4, fourth: 3, unfinished: 5 }),
  });
  await openFromMenu(page);
  await expect(bars(page).first()).toHaveText('First 7');

  await page.getByRole('button', { name: 'Clear results' }).click();
  await expect(page.getByRole('heading', { name: 'Clear your results?' })).toBeFocused();
  await page.getByRole('button', { name: 'Clear results' }).click();
  await expect(page.getByRole('heading', { name: 'Your results' })).toBeFocused();

  await page.reload();
  await openFromMenu(page);
  await expect(page.getByRole('dialog')).toContainText('Finish a game');
});

test('the bars are in proportion', async ({ page }) => {
  await openWith(page, { 'diamonds-results': writeTally({ first: 8, second: 4, third: 2, fourth: 0, unfinished: 6 }) });
  await openFromMenu(page);

  const widths = await page.locator('.bar').evaluateAll((all) => all.map((bar) => bar.getBoundingClientRect().width));
  const [longest = 0] = widths;

  expect(longest).toBeGreaterThan(80);
  expect(widths.map((width) => Math.round((width / longest) * 8))).toEqual([8, 4, 2, 0, 6]);
});

[
  [320, 568],
  [568, 320],
  [390, 664],
  [1280, 800],
].forEach(([width = 0, height = 0]) => {
  test(`your results fit without scrolling, even with big numbers in a wide font (${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openWith(page, {
      'diamonds-results': writeTally({ first: 1234, second: 1000, third: 999, fourth: 1, unfinished: 1233 }),
    });
    await useWideFont(page);
    await openFromMenu(page);

    const dialog = page.getByRole('dialog');
    const overflow = await dialog.evaluate((box) => [box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth]);
    const overlaps = await bars(page).evaluateAll((rows) =>
      rows.filter((row) => {
        const [name, bar, count] = Array.from(row.children, (part) => {
          const contents = document.createRange();
          contents.selectNodeContents(part);

          return { box: part.getBoundingClientRect(), words: contents.getBoundingClientRect() };
        });
        const nameEnds = name?.words.right ?? Infinity;
        const countEnds = count?.words.right ?? Infinity;

        // Half a pixel is only rounding.
        return nameEnds > (bar?.box.left ?? 0) + 0.5 || countEnds > row.getBoundingClientRect().right + 0.5;
      }).length,
    );

    expect(overflow).toEqual([0, 0]);
    expect(overlaps).toBe(0);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});
